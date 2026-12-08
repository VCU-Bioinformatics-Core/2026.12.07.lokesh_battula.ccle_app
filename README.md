# Breast cancer models: gene expression, copy number, mutations, protein

Interactive report of human breast cancer cell lines (77) and organoids (30) from
DepMap 26Q3 Public (Broad Institute) and CCLE 2019 proteomics.

**Open it:** https://vcu-bioinformatics-core.github.io/2026.12.07.lokesh_battula.ccle_app/

- Type or paste any gene list (comma- or newline-separated) at the top of the page and press
  **Show genes**. 20,088 genes are available; the page loads only the data it needs.
- Switch between cell lines and organoids; pick a gene (or use the arrow keys); hover any point.
- **Correlate two genes** (button at the top, card below the plots): scatter plot of any two
  genes' RNA across the cell lines or organoids, with Pearson r and Spearman rho, p-values, a
  fitted line and per-subtype values.
- Links keep the view: `index.html#set=cell_lines&gene=EGFR&genes=MYC,EGFR,ERBB2&cx=ESR1&cy=GATA3`
- "Data sources and methods" at the bottom of the page explains units, thresholds and subtypes.

## Data
- DepMap DepMap 26Q3 Public: RNA (log2 TPM+1), gene copy number relative to ploidy, protein-altering
  somatic mutations, model annotation. DepMap data are CC BY 4.0: cite DepMap
  (https://depmap.org/portal/) and the release.
- CCLE 2019 mass-spectrometry proteomics (Nusinow et al., Cell 2020), via cBioPortal.
- `data/meta.json` and `data/g*.json` hold every gene's values (format in the header of the
  build script, `05_build_site.py`).

Built 2026-12-08 by the VCU Bioinformatics Core. Plotting: plotly.js (MIT license).
