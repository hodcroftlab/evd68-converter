# Fermon Annotation Converter

This web tool lets you convert between the **original Fermon (AY426531.1) annotation** and the **corrected genome annotation** for *Enterovirus D68 (EV-D68)*.

## 🔍 Features

- Enter a **Nucleotide Position** to view the corresponding gene and amino acid in both annotations.
- Enter a **P1/P2/P3 Polyprotein Position** to view the corresponding gene and amino acid in both annotations.
- Enter a **Fermon (AY426531.1)** gene and amino acid to see the corrected annotation and nucleotide position.
- Enter a **Fermon (corrected)** gene and amino acid to find the original Fermon position and nucleotide position.
- Results are shown as a table with one row per coordinate system; the corrected value is highlighted with a "changed" tag when it differs from the original annotation.
- **Shareable links**: the address bar always reflects the last conversion, so a result can be shared by copying the URL (see below).
- **Genome marker**: the converted position is marked in the genome figure, inside the protein box of the original Fermon annotation. Protein boxes are not drawn to scale, so the marker shows the relative position within the protein.

## 🚀 How to Use

1. Open the site: [https://hodcroftlab.github.io/evd68-converter/](https://hodcroftlab.github.io/evd68-converter/)
2. Use the input fields to:
   - Enter a nucleotide position
   - OR enter a Polyprotein position (P1/P2/P3 + AA)
   - OR enter Fermon (AY426531.1) annotation (gene + AA)
   - OR enter Fermon (corrected) annotation (gene + AA)
3. The matching positions and relationships will be displayed below the form.

## 🔗 Shareable links

Open the site with one of these parameters to fill in the form and convert immediately:

| Parameter | Example | Converts from |
|---|---|---|
| `nt` | `?nt=2389` | Nucleotide position |
| `original` | `?original=VP1:12` | Fermon (AY426531.1) gene and amino acid |
| `corrected` | `?corrected=VP3:236` | Fermon (corrected) gene and amino acid |
| `p` | `?p=P1:553` | Polyprotein region and amino acid |

Example: https://hodcroftlab.github.io/evd68-converter/?original=VP1:12

## 🌐 Hosting

This static site is hosted via **GitHub Pages**. The `Convert Annotation` workflow ([.github/workflows/converter.yml](.github/workflows/converter.yml)) regenerates `lookup.js` from `reference.gbk`, assembles the site into `public/` and deploys it on every push to `master`, every Sunday, and on manual runs. Pull requests only run the build as a check.

For this to take effect, the repository's **Settings → Pages → Source** must be set to **GitHub Actions**. With "Deploy from a branch", the committed files are served directly and the workflow's deploy has no effect.

## 🛠️ Development

Serve the site locally from the repository root and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

- Regenerate the conversion data with `python convert_annotation.py reference.gbk --export` (writes `lookup.js`).
- `index.html` and `about.html` load `static/css/style.css?v=N` and `static/js/script.js?v=N`. Increase `N` whenever you change these files, so browsers fetch the new version instead of a cached one.
- The genome marker finds the protein boxes in `images/evd68_genome.svg` by their element ids (`rect4`, `rect10`, …; see `GENE_BOX_IDS` in `static/js/script.js`). If you edit the figure and an id changes, update that mapping, otherwise the marker is not shown for that protein.
