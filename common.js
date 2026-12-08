// Shared code for the site's tool pages (genetics.html): data loading from data/ and statistics.
// The report page (report.html) keeps its own inline copy of the loader and the correlation stats.
"use strict";

const CG = {};   // namespace

CG.esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
CG.fmt = (v, d = 2) => (v === null || v === undefined || !isFinite(v)) ? "–" : Number(v).toFixed(d);
CG.rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
CG.fmtP = p => p === null || p === undefined || isNaN(p) ? "–" : p === 0 ? "< 1e-300" :
  p < 1e-4 ? p.toExponential(1).replace("e", "×10^") : p.toPrecision(2);
CG.fmtPh = p => CG.fmtP(p).replace(/×10\^(-?\d+)/, (m, e) => `×10<sup>${e}</sup>`);
CG.csvCell = v => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
CG.download = (name, lines) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], {type: "text/csv"}));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ---------------------------------------------------------------- data
// meta.json = {release, created, models{id, ModelType, CellLineName, Subtype, ...}, lin, shards,
// shardName, subtypeOrder, colors, symbols}; shard = {GENE: {r, c, p, m, mk, o, l}}
CG.SETS = {cell_lines: {mt: "Cell Line", label: "cell lines", col: "Cell line"},
           organoids: {mt: "Organoid", label: "organoids", col: "Organoid"}};
CG.CN_CUTS = [[0.3, "Deep deletion"], [0.7, "Loss"], [1.3, "Neutral"], [2.0, "Gain"], [Infinity, "Amplification"]];
CG.cnCall = x => x === null || x === undefined ? null : CG.CN_CUTS.find(c => x < c[0])[1];
CG.MK = {any: 1, hot: 2, lof: 4, drv: 8};

CG.load = async function (base) {
  const res = await fetch(base + "meta.json", {cache: "no-cache"});
  if (!res.ok) throw new Error(`Could not read ${base}meta.json (HTTP ${res.status}).`);
  const meta = await res.json(), where = new Map(), cache = {}, loading = {};
  meta.shards.forEach((gs, k) => gs.forEach(g => where.set(g.toUpperCase(), [g, k])));
  const shard = k => loading[k] || (loading[k] = fetch(base + meta.shardName.replace("{}", String(k).padStart(3, "0")))
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(d => { Object.assign(cache, d); })
    .catch(e => { delete loading[k]; throw e; }));
  const M = meta.models, sets = {};
  for (const [key, def] of Object.entries(CG.SETS)) {
    const idx = M.ModelType.map((t, i) => t === def.mt ? i : -1).filter(i => i >= 0);
    if (idx.length) sets[key] = {key, ...def, idx, n: idx.length,
      id: idx.map(i => M.id[i]), name: idx.map(i => M.CellLineName[i] || M.id[i]),
      subtype: idx.map(i => M.Subtype[i] || "Not annotated")};
  }
  const once = {};
  const json = (name) => once[name] || (once[name] = fetch(base + name).then(r => {
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${name}`); return r.json(); })
    .catch(e => { delete once[name]; throw e; }));
  return {
    meta, sets, genes: new Map([...where].map(([k, v]) => [k, v[0]])),
    resolve: q => where.has(String(q || "").trim().toUpperCase()) ? where.get(String(q).trim().toUpperCase())[0] : null,
    ensure: genes => Promise.all([...new Set(genes.map(g => where.get(g.toUpperCase())[1]))].map(shard)),
    rec: g => cache[g] || {},
    alterations: () => json("alterations.json"),
    // all RNA (screen B): Float32Array per gene on demand from one uint16 matrix
    expr: (() => { let p = null; return (onProgress) => p || (p = (async () => {
      const genes = await json("expr_genes.json");
      const r = await fetch(base + "expr.bin"); if (!r.ok) throw new Error(`HTTP ${r.status} for expr.bin`);
      let buf;
      const total = +r.headers.get("content-length") || 0;
      if (r.body && r.body.getReader && onProgress) {
        const reader = r.body.getReader(), parts = []; let got = 0;
        for (;;) { const {done, value} = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress(got, total); }
        buf = new Uint8Array(got); let o = 0; for (const v of parts) { buf.set(v, o); o += v.length; }
        buf = buf.buffer;
      } else buf = await r.arrayBuffer();
      const nm = M.id.length, u16 = new Uint16Array(buf);
      if (u16.length !== genes.length * nm) throw new Error("expr.bin does not match expr_genes.json");
      return {genes, nm, u16};
    })().catch(e => { p = null; throw e; })); })(),
  };
};

// values of a per-model array (over meta.models) for one set
CG.pick = (arr, set) => arr ? set.idx.map(i => arr[i] ?? null) : null;

// mutation strings "p.H1047R (hotspot); p.E545K" -> [{label, flags}]
CG.variants = s => !s ? [] : String(s).split("; ").map(v => {
  const m = v.match(/^(.*?)(?: \(([^()]*)\))?$/);
  return {label: m[1], flags: m[2] ? m[2].split(", ") : []};
});

// ---------------------------------------------------------------- statistics
CG.median = a => { if (!a.length) return null; const s = Float64Array.from(a).sort(), m = s.length >> 1;
                   return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
CG.rankAvg = function (a) {           // average ranks (1-based) and the tie term sum(t^3 - t)
  const o = Array.from(a, (_, i) => i).sort((i, j) => a[i] - a[j]), r = new Float64Array(a.length);
  let tie = 0;
  for (let k = 0; k < o.length;) { let e = k; while (e + 1 < o.length && a[o[e + 1]] === a[o[k]]) e++;
    const t = e - k + 1; if (t > 1) tie += t * t * t - t;
    for (let q = k; q <= e; q++) r[o[q]] = (k + e) / 2 + 1; k = e + 1; }
  r.tie = tie; return r;
};
CG.pearson = function (x, y) {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
};
CG.lgamma = function (z) {            // Lanczos (g = 7)
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
             12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - CG.lgamma(1 - z);
  z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
};
CG.betacf = function (a, b, x) {
  const tiny = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < tiny) d = tiny; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny; c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
};
CG.ibeta = function (a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(CG.lgamma(a + b) - CG.lgamma(a) - CG.lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * CG.betacf(a, b, x) / a : 1 - bt * CG.betacf(b, a, 1 - x) / b;
};
CG.pCorr = function (r, n) {          // two-sided p of a correlation, t test with n - 2 df
  if (r === null || n < 3) return null; if (Math.abs(r) >= 1) return 0;
  const df = n - 2; return CG.ibeta(df / 2, 0.5, df / (df + r * r * df / (1 - r * r)));
};
CG.corr = function (X, Y) {
  const n = X.length, r = n >= 3 ? CG.pearson(X, Y) : null,
        rho = n >= 3 ? CG.pearson(Array.from(CG.rankAvg(X)), Array.from(CG.rankAvg(Y))) : null;
  return {n, r, rho, pr: CG.pCorr(r, n), prho: CG.pCorr(rho, n)};
};
CG.gammq = function (a, x) {          // regularized upper incomplete gamma Q(a, x)
  if (x <= 0) return 1;
  const gln = CG.lgamma(a);
  if (x < a + 1) {                    // series for P
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - gln);
  }
  const tiny = 1e-300; let b = x + 1 - a, c = 1 / tiny, d = 1 / b, h = d;   // continued fraction for Q
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c; if (Math.abs(c) < tiny) c = tiny; d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.exp(-x + a * Math.log(x) - gln) * h;
};
CG.normSf2 = z => CG.gammq(0.5, z * z / 2);     // two-sided normal tail P(|Z| > |z|) = erfc(|z|/sqrt 2)

// exact null distribution of U (no ties): counts c[u] for u = 0..n1*n2 (cached)
CG._uExact = {};
CG.uExactCounts = function (n1, n2) {
  const key = n1 < n2 ? `${n1},${n2}` : `${n2},${n1}`; if (CG._uExact[key]) return CG._uExact[key];
  const [a, b] = n1 < n2 ? [n1, n2] : [n2, n1];
  // f[i][j][u]: arrangements of i (sample A) and j (sample B) with U = u; recursion on the largest value
  let prev = [];                       // prev[j] = Float64Array for i - 1
  for (let i = 0; i <= a; i++) {
    const cur = [];
    for (let j = 0; j <= b; j++) {
      const f = new Float64Array(i * j + 1);
      if (i === 0 || j === 0) f[0] = 1;
      else {
        const fa = prev[j], fb = cur[j - 1];   // largest is from A (adds j) or from B (adds 0)
        for (let u = 0; u < fa.length; u++) f[u + j] += fa[u];
        for (let u = 0; u < fb.length; u++) f[u] += fb[u];
      }
      cur.push(f);
    }
    prev = cur;
  }
  return (CG._uExact[key] = prev[b]);
};

// Mann-Whitney U test as scipy.stats.mannwhitneyu(x, y, alternative="two-sided", method="auto"):
// exact if either sample has <= 8 values and there are no ties, otherwise normal approximation
// with tie and continuity correction. Ranks of the pooled values may be passed in (screens).
CG.mannWhitney = function (x, y, pooled) {
  const n1 = x.length, n2 = y.length;
  if (!n1 || !n2) return {n1, n2, U: null, p: null};
  const R = pooled || CG.rankAvg(Array.from(x).concat(Array.from(y)));
  let R1 = 0; for (let i = 0; i < n1; i++) R1 += R[i];
  return CG.mwFromRanks(R1, n1, n2, R.tie);
};
// the same from the altered group's rank sum R1 in the pooled ranks and the pooled tie term
CG.mwFromRanks = function (R1, n1, n2, tie) {
  if (!n1 || !n2) return {n1, n2, U: null, p: null};
  const U1 = R1 - n1 * (n1 + 1) / 2, U2 = n1 * n2 - U1, U = Math.max(U1, U2), n = n1 + n2;
  let p, method;
  if ((n1 <= 8 || n2 <= 8) && !tie) {
    const c = CG.uExactCounts(n1, n2); let tot = 0, ge = 0;
    for (let u = 0; u < c.length; u++) { tot += c[u]; if (u >= U) ge += c[u]; }
    p = Math.min(1, 2 * ge / tot); method = "exact";
  } else {
    const s = Math.sqrt(n1 * n2 / 12 * ((n + 1) - tie / (n * (n - 1))));
    const z = s ? (U - n1 * n2 / 2 - 0.5) / s : 0;
    p = s ? Math.min(1, CG.normSf2(Math.max(z, 0)) ) : 1; method = "normal";
  }
  return {n1, n2, U: U1, p, method};
};

// van Elteren test: Wilcoxon rank-sum stratified by subtype (weights 1 / (n_s + 1)), normal
// approximation with tie correction, no continuity correction. groups: [{x: [...], y: [...]}]
CG.vanElteren = function (strata) {
  let T = 0, E = 0, V = 0, used = 0;
  for (const {x, y} of strata) {
    const n1 = x.length, n2 = y.length, n = n1 + n2; if (!n1 || !n2) continue;
    const R = CG.rankAvg(Array.from(x).concat(Array.from(y))); let W = 0; for (let i = 0; i < n1; i++) W += R[i];
    const w = 1 / (n + 1);
    T += W * w; E += n1 * (n + 1) / 2 * w;
    V += n1 * n2 / 12 * ((n + 1) - (n > 1 ? R.tie / (n * (n - 1)) : 0)) * w * w; used++;
  }
  if (!used || V <= 0) return {p: null, strata: used};
  const z = (T - E) / Math.sqrt(V);
  return {z, p: CG.normSf2(z), strata: used};
};

// Hodges-Lehmann shift: median of all differences x_i - y_j
CG.hodgesLehmann = function (x, y) {
  if (!x.length || !y.length) return null;
  const d = new Float64Array(x.length * y.length); let k = 0;
  for (const a of x) for (const b of y) d[k++] = a - b;
  return CG.median(d);
};

// Benjamini-Hochberg q-values (nulls kept as null)
CG.bh = function (p) {
  const idx = p.map((v, i) => [v, i]).filter(([v]) => v !== null && !isNaN(v)).sort((a, b) => a[0] - b[0]);
  const m = idx.length, q = new Array(p.length).fill(null); let run = 1;
  for (let k = m - 1; k >= 0; k--) { run = Math.min(run, idx[k][0] * m / (k + 1)); q[idx[k][1]] = run; }
  return q;
};

// base64 bitset (bit i of byte i >> 3) -> Uint8Array of 0/1 of length n
CG.bits = function (b64, n) {
  const out = new Uint8Array(n); if (!b64) return out;
  const s = atob(b64);
  for (let i = 0; i < n; i++) out[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return out;
};

if (typeof module !== "undefined") module.exports = CG;
