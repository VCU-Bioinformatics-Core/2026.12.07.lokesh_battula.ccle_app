# Data status: genetic background & expression

What the site holds, what is planned, and what needs a decision. Items are ticked as they ship.
Last updated: 2026-12-10.

Status: ✅ in the site · ⬜ planned · ❓ to discuss

## Data

| Variation / data type | Source | Status | Where used |
|---|---|---|---|
| Gene expression: RNA log2(TPM+1) | DepMap 26Q3 | ✅ | All tools |
| Point mutations and small insertions/deletions: missense, nonsense, frameshift, in-frame indels, splice site, start/stop lost. Protein-altering only (VEP impact HIGH/MODERATE) | DepMap 26Q3 OmicsSomaticMutations (Mutect2, hg38) | ✅ | Report (●, tables); Genetic Background & Expression |
| Mutation classes: hotspot, likely loss of function, high impact in a known oncogene/tumor suppressor, specific protein changes | DepMap flags (Hotspot, LikelyLoF, OncogeneHighImpact, TumorSuppressorHighImpact) | ✅ | Genetic Background & Expression |
| Gene-level copy number (relative to ploidy): amplification ≥ 2, gain ≥ 1.3, loss < 0.7, deep deletion < 0.3, and the continuous ratio | DepMap 26Q3 OmicsCNGeneWGS (exome CN for models without WGS) | ✅ | Report (▲ ▼, RNA vs CN); Genetic Background & Expression |
| Protein (mass spectrometry) | CCLE 2019 (Nusinow et al. 2020), about 30 cell lines | ✅ | Report |
| Molecular subtypes (Luminal, HER2-amp, Basal A/B, TNBC) | CCLE 2019 + DepMap receptor status / inferred subtypes | ✅ | All tools (colors, per-subtype statistics, subtype-adjusted p) |
| Known cancer genes (filter) | DepMap oncogene/tumor-suppressor/hotspot flags across all DepMap models (842 genes) | ✅ | Genetic Background & Expression, panel 2 |
| Gene fusions (RNA) | DepMap 26Q3 OmicsFusionFiltered | ⬜ | Planned: new alteration class |
| Genome-wide signatures: ploidy, whole-genome doubling, LOH fraction, chromosomal instability, MSI | DepMap 26Q3 OmicsGlobalSignatures | ⬜ | Planned: strata / continuous covariates |
| Gene coordinates and gene models (hg38) | NCBI RefSeq GRCh38 (MANE Select transcripts), matched to DepMap genes by Entrez ID | ✅ | Genome Navigator |
| Copy-number segments (exact breakpoints, focal vs arm-level) | DepMap 26Q3 OmicsCNSegmentsWGS (download by hand) | ⬜ | Planned: Genome Navigator (now shows gene-level copy number) |
| Non-coding somatic variants (promoter, UTR, intronic) | Not in the DepMap public release (protein-altering calls only); would need WGS calls from another source | ❓ | — |
| Public epigenomic tracks: ENCODE candidate regulatory elements; MCF-7 H3K27ac, H3K4me3, ATAC-seq, ESR1, FOXA1, CTCF; phyloP conservation | ENCODE portal and UCSC, loaded live by the browser (not copied) | ✅ | Genome Navigator, "Add tracks" |
| Large structural variants: translocations, large insertions/deletions beyond exome indels | Not in DepMap 26Q3; candidates: Sanger Cell Model Passports, CCLE 2019 (Ghandi et al.) | ❓ | Check coverage and license |
| Germline status (e.g. BRCA1/2) | Not separated in DepMap (tumor-only calling); literature / Cell Model Passports | ❓ | — |
| Promoter methylation (e.g. BRCA1 silencing) | CCLE 2019 RRBS | ❓ | — |
| Combined backgrounds (e.g. PIK3CA-mutant and ERBB2-amplified) | Derived from the above | ❓ | — |
| Target–disease evidence for breast cancer (overall and per data type), tractability, clinical-stage drugs, safety liabilities, chemical probes | Open Targets Platform 26.09 (CC0): snapshot in the site for the table; gene cards fetched live | ✅ | Open Targets Integrated (preview) |
| Drug-induced expression changes: measured for BT-474 and Hs 578T; predicted for every breast model with RNA (379 drugs × 3 doses, 956 genes) | Tahoe-100M (CC0) via the Zo-1 release (zolabs/zo1, Apache-2.0, gated download); Zo-1 zero-shot rule with CCLE RNA as the control profile | ✅ | Predicted Tahoe drug responses (preview; Zo-1 zero-shot rule, not the trained Zo-1 model). New data type. Predictions capture which genes move, not which models are specifically sensitive |
| CRISPR gene effect (dependency) in breast lines | DepMap CRISPR (Chronos), as served live by Open Targets (CC BY 4.0); release may differ from our 26Q3 omics | ✅ | Open Targets Integrated (preview), gene card only. New: the original request excluded dependency data |

## Tools

- [x] Start page (portal) linking the tools; old report links forwarded to `report.html`
- [x] Gene expression report (`report.html`)
- [x] Correlate two genes (in the report)
- [x] Genetic Background & Expression (`genetics.html`), panel 1: expression in altered vs wild-type models, overall and per subtype, with subtype-adjusted p (van Elteren)
- [x] Panel 2: one gene's expression vs every alteration (mutation classes, amplification, deep deletion; amplicons tested once)
- [x] Panel 3: one alteration vs every gene's expression (or Spearman with the copy-number ratio)
- [ ] Fusions as an alteration class
- [ ] Genome-wide signatures (WGD, ploidy, LOH, CIN, MSI) as groups or covariates
- [x] Genome Navigator (`genome.html`): mutations, RNA and copy number per model on the genome (WashU Epigenome Browser), with public epigenomic tracks and your own tracks on request
- [ ] Genome Navigator: copy-number segments instead of gene-level values
- [ ] Genome Navigator: epigenomic tracks from more breast models (only MCF-7 in ENCODE; other lines in GEO/Cistrome)
- [x] Open Targets Integrated (`opentargets.html`, preview, not on the start page yet): ranked table of breast cancer genes with Open Targets evidence, tractability and clinical stage next to our expression / copy number / mutation frequencies; hypothesis map; gene card with drugs, safety, probes, target profile and CRISPR dependency vs RNA
- [x] Predicted Tahoe drug responses via Zo-1's zero-shot rule (`zo1.html`, not the trained Zo-1 model; preview, not on the start page yet): predicted expression changes for 379 Tahoe drugs per breast model (heatmap by subtype, response size, top up/down genes, drug ranking), with measured Tahoe responses and drug-specific ranks for BT-474 and Hs 578T; HMEL (non-cancerous) included as a reference line

## Caveats

- **Small numbers:** 77 cell lines and 30 organoids. Only 93 genes are mutated in ≥ 10 models (of 107), and 847 in ≥ 5. Most single alterations cannot reach significance after correcting for multiple tests. The screens find candidates; check each one in panel 1.
- **Subtype confounding:** many alterations are tied to a subtype (e.g. TP53 mutations in basal lines). An overall difference can reflect subtype alone. Compare the subtype-adjusted p and the per-subtype rows.
- **Germline variants:** mutations are called without a matched normal, so some germline variants may be included.
- **Copy number:** values are relative to each model's ploidy. Models without WGS use older exome copy number (column `CN_Source` in the report's tables).
- **Long genes:** genes such as TTN or MUC16 collect many passenger mutations. The "known cancer genes only" filter is on by default for this reason.
