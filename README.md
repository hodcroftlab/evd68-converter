# Fermon Annotation Converter

This web tool lets you convert between the **original Fermon (AY426531.1) annotation** and the **corrected genome annotation** for *Enterovirus D68 (EV-D68)*.

## 🔍 Features

- Enter a **Nucleotide Position** to view the corresponding gene and amino acid in both annotations.
- Enter a **P1/P2/P3 Polyprotein Position** to view the corresponding gene and amino acid in both annotations.
- Enter a **Fermon (AY426531.1)** gene and amino acid to see the corrected annotation and nucleotide position.
- Enter a **Fermon (corrected)** gene and amino acid to find the original Fermon position and nucleotide position.
- Visualize changes caused by the VP1/VP3 shift.

## 🚀 How to Use

1. Open the site: [https://hodcroftlab.github.io/evd68-converter/](https://hodcroftlab.github.io/evd68-converter/)
2. Use the input fields to:
   - Enter a nucleotide position
   - OR enter a Polyprotein position (P1/P2/P3 + AA)
   - OR enter Fermon annotation (gene + AA)  
   - OR enter Fermon (corrected) annotation (gene + AA)
3. The matching positions and relationships will be displayed below the form.

## 🌐 Hosting

This static site is hosted via **GitHub Pages**. The `Convert Annotation` workflow ([.github/workflows/converter.yml](.github/workflows/converter.yml)) regenerates `lookup.js` from `reference.gbk`, assembles the site into `public/` and deploys it on every push to `master`, every Sunday, and on manual runs. Pull requests only run the build as a check.

For this to take effect, the repository's **Settings → Pages → Source** must be set to **GitHub Actions**. With "Deploy from a branch", the committed files are served directly and the workflow's deploy has no effect.
