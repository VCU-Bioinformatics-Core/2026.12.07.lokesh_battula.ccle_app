# Breast cancer models: gene expression, copy number, mutations, protein

Interactive tools for human breast cancer cell lines (77) and organoids (30) from
DepMap 26Q3 Public (Broad Institute) and CCLE 2019 proteomics.

**Open it:** https://vcu-bioinformatics-core.github.io/2026.12.07.lokesh_battula.ccle_app/

The start page links to the tools:

- **Gene expression report** (`report.html`): type or paste any gene list (comma- or
  newline-separated) at the top and press **Show genes**. 20,088 genes are available; the
  page loads only the data it needs. Switch between cell lines and organoids, pick a gene (or
  use the arrow keys), hover any point. "Data sources and methods" at the bottom explains units,
  thresholds and subtypes.
- **Correlate two genes** (card in the report): scatter plot of any two genes' RNA across the
  cell lines or organoids, with Pearson r and Spearman rho, p-values, a fitted line and
  per-subtype values.
- **Genetic Background & Expression** (`genetics.html`): RNA of a gene in models with vs without
  an alteration (mutation, hotspot, likely loss of function, a specific protein change,
  amplification, deletion, or the copy-number ratio itself), with Mann-Whitney and
  subtype-adjusted (van Elteren) p-values; screens of one gene against every alteration and of
  one alteration against every gene.
- **Genome Navigator** (`genome.html`): the WashU Epigenome Browser (hg38) with every model's
  mutations, RNA and copy number as tracks, one heatmap row per model grouped by subtype; public
  epigenomic tracks (ENCODE, UCSC) or any track URL can be added. Built by `06_build_genome.py`
  (files in `tracks/`, browser in `vendor/epgg/`).

Links keep the view, e.g.
`report.html#set=cell_lines&gene=EGFR&genes=MYC,EGFR,ERBB2&cx=ESR1&cy=GATA3` or
`genetics.html#set=cell_lines&a=PIK3CA&k=hot&b=ESR1&sync=1` or
`genome.html#set=cell_lines&gene=ERBB2`. Older links to `index.html#...` still work.

[docs/data_status.md](docs/data_status.md) lists which genetic data are in the site and which
are planned.

## Data
- DepMap 26Q3 Public: RNA (log2 TPM+1), gene copy number relative to ploidy, protein-altering somatic
  mutations with DepMap's hotspot / likely-LoF / cancer-gene flags, model annotation. DepMap
  data are CC BY 4.0: cite DepMap (https://depmap.org/portal/) and the release.
- CCLE 2019 mass-spectrometry proteomics (Nusinow et al., Cell 2020), via cBioPortal.
- Known cancer genes (for the "known cancer genes only" filter): genes with a DepMap
  oncogene/tumor-suppressor high-impact flag or a hotspot mutation in any DepMap model.
- `data/meta.json`, `data/g*.json`, `data/alterations.json`, `data/expr.bin` and
  `data/expr_genes.json` hold the values (formats in the header of the build script,
  `05_build_site.py`).

Built 2026-12-08 by the VCU Bioinformatics Core. Plotting: plotly.js (MIT license). Genome browser:
WashU Epigenome Browser (Li et al., Nucleic Acids Research 2019; non-commercial license in
`vendor/epgg/LICENSE.txt`). Gene models: NCBI RefSeq.
