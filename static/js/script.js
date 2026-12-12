// Each input is bound to the updater for its annotation scheme. The last
// field the user touched decides what the Convert button converts from.
const updaters = {
  nt: updateFromNucleotide,
  fermon_gene: updateFromFermonOld,
  fermon_pos: updateFromFermonOld,
  new_fermon_gene: updateFromCorrected,
  new_fermon_pos: updateFromCorrected,
  p_segment: updateFromP,
  p_pos: updateFromP,
};
let lastUpdater = null;
for (const id in updaters) {
  const el = document.getElementById(id);
  el.addEventListener("input", () => { lastUpdater = updaters[id]; });
  el.addEventListener("change", () => { lastUpdater = updaters[id]; updaters[id](); });
}
document.getElementById("conversionForm").addEventListener("submit", function (e) {
  e.preventDefault(); // prevent full page reload
  if (lastUpdater) {
    lastUpdater();
  } else {
    showResult("Enter a position in any field to convert it.", "info", false);
  }
});

// Shows (or hides, when message is empty) the result box with an alert
// style, so the box is never rendered as an empty coloured bar.
function showResult(message, kind = "info", isHtml = false) {
  const resultDiv = document.getElementById("result");
  if (!message) {
    const status = document.getElementById("result-status");
    if (status) status.textContent = "";
    resultDiv.hidden = true;
    resultDiv.className = "";
    resultDiv.textContent = "";
    return;
  }
  resultDiv.className = `alert alert-${kind}`;
  if (isHtml) resultDiv.innerHTML = message;
  else resultDiv.textContent = message;
  resultDiv.hidden = false;
  announce(resultDiv);
}

// A box that is unhidden and filled in the same step is often not read out by
// screen readers, so a separate, always-present status line carries a plain
// text version of the result (e.g. "Nucleotide 2389. Polyprotein P1 553. ...").
function announce(resultDiv) {
  const status = document.getElementById("result-status");
  if (!status) return;
  const rows = resultDiv.querySelectorAll ? resultDiv.querySelectorAll("tr") : [];
  let text = resultDiv.textContent;
  if (rows.length) {
    text = Array.from(rows, (tr) =>
      Array.from(tr.cells, (cell) => cell.textContent.trim().replace(/\s+/g, " ")).join(" ")
    ).join(". ");
    const note = resultDiv.querySelector(".result-note");
    if (note) text += `. ${note.textContent}`;
  }
  status.textContent = text;
}

// Reverse indices built once from lookup.js so any box can resolve its
// counterpart entries in O(1). Earlier (lowest-nt) entries win ties, matching
// lookup.js's ascending nt insertion order.
const fermonIndex = {};
const correctedIndex = {};
const pIndex = {};
// Valid [min, max] per gene/segment, used to tell the user what range is
// accepted when a position is not found.
const fermonRange = {};
const correctedRange = {};
const pRange = {};
const ntRange = [Infinity, -Infinity];
// Nucleotide span of each original Fermon gene, used to place the marker
// inside that gene's box in the genome figure.
const fermonNtRange = {};
function extend(ranges, name, value) {
  const r = ranges[name] || (ranges[name] = [Infinity, -Infinity]);
  r[0] = Math.min(r[0], value);
  r[1] = Math.max(r[1], value);
}
function rangeText(r) {
  return r ? `${r[0]}–${r[1]}` : "none";
}
for (const key in lookup) {
  const entry = lookup[key];
  ntRange[0] = Math.min(ntRange[0], entry.nt);
  ntRange[1] = Math.max(ntRange[1], entry.nt);
  extend(fermonRange, entry.fermon.gene, entry.fermon.aa);
  extend(correctedRange, entry.corrected.gene, entry.corrected.aa);
  extend(fermonNtRange, entry.fermon.gene, entry.nt);
  if (entry.p) extend(pRange, entry.p.segment, entry.p.aa);

  const fermonKey = `${entry.fermon.gene}_${entry.fermon.aa}`;
  if (!(fermonKey in fermonIndex)) fermonIndex[fermonKey] = entry;

  const correctedKey = `${entry.corrected.gene}_${entry.corrected.aa}`;
  if (!(correctedKey in correctedIndex)) correctedIndex[correctedKey] = entry;

  if (entry.p) {
    const pKey = `${entry.p.segment}_${entry.p.aa}`;
    if (!(pKey in pIndex)) pIndex[pKey] = entry;
  }
}

// Fills every box from a single resolved lookup entry, keeping all
// annotation schemes in sync regardless of which box triggered the lookup.
function populateFromEntry(entry) {
  document.getElementById("nt").value = entry.nt;
  document.getElementById("fermon_gene").value = entry.fermon.gene;
  document.getElementById("fermon_pos").value = entry.fermon.aa;
  document.getElementById("new_fermon_gene").value = entry.corrected.gene;
  document.getElementById("new_fermon_pos").value = entry.corrected.aa;
  document.getElementById("p_segment").value = entry.p.segment;
  document.getElementById("p_pos").value = entry.p.aa;
}

// Builds the results table shown after a successful conversion: one row per
// coordinate system, the corrected value highlighted when it differs from the
// original, and a one-line note explaining what changed.
function describeEntry(entry) {
  const { fermon, corrected, p } = entry;
  const changed = fermon.gene !== corrected.gene || fermon.aa !== corrected.aa;

  // Moved residues (original VP1 1–12, now VP3 236–247) get no note: the
  // highlighted VP3 value already shows the change.
  let note = "";
  if (!changed) {
    note = "Same position in both annotations.";
  } else if (fermon.gene === "VP1" && corrected.gene === "VP1") {
    note = "VP1 positions are 12 lower in the corrected annotation.";
  }

  const tag = changed ? ' <span class="tag">changed</span>' : "";
  const rows = [
    ["Nucleotide", `${entry.nt}`, false],
    ["Polyprotein", `${p.segment} ${p.aa}`, false],
    ["Fermon (AY426531.1)", `${fermon.gene} ${fermon.aa}`, false],
    ["Fermon (corrected)", `${corrected.gene} ${corrected.aa}${tag}`, changed],
  ];

  const body = rows
    .map(([label, value, highlight]) =>
      `<tr${highlight ? ' class="is-changed"' : ""}><th scope="row">${label}</th><td>${value}</td></tr>`)
    .join("");

  return `<table class="result-table"><caption class="visually-hidden">Converted position</caption>` +
    `<tbody>${body}</tbody></table>` +
    (note ? `<p class="result-note">${note}</p>` : "");
}

// Shared success path for every updater: sync all fields, show the result,
// make the address bar a shareable link, and mark the position in the figure.
function showEntry(entry, source) {
  populateFromEntry(entry);
  showResult(describeEntry(entry), "info", true);
  setShareUrl(entry, source);
  drawMarker(entry);
}

// Shared failure path: the message explains the valid range; any previous
// link or marker no longer matches the inputs, so remove them.
function showNotFound(message) {
  showResult(message, "warning");
  setShareUrl(null);
  drawMarker(null);
}

function clearForm() {
  // reset() restores every select to its disabled placeholder option and
  // empties the number inputs.
  document.getElementById("conversionForm").reset();
  lastUpdater = null;
  showResult("");
  setShareUrl(null);
  drawMarker(null);
}

function updateFromNucleotide() {
  const nt = parseInt(document.getElementById("nt").value);
  showResult("");

  if (isNaN(nt)) return;

  const entry = lookup[`nt_${nt}`];
  if (!entry) {
    showNotFound(`Nucleotide ${nt} is outside the coding region. Valid range: ${rangeText(ntRange)}.`);
    return;
  }
  showEntry(entry, "nt");
}

function updateFromFermonOld() {
  const gene = document.getElementById("fermon_gene").value;
  const aa = parseInt(document.getElementById("fermon_pos").value);
  showResult("");

  if (!gene || isNaN(aa)) return;

  const entry = fermonIndex[`${gene}_${aa}`];
  if (!entry) {
    showNotFound(`Position ${aa} is not in Fermon (AY426531.1) ${gene}. Valid range: ${rangeText(fermonRange[gene])}.`);
    return;
  }
  showEntry(entry, "original");
}

function updateFromCorrected() {
  const gene = document.getElementById("new_fermon_gene").value;
  const aa = parseInt(document.getElementById("new_fermon_pos").value);
  showResult("");

  if (!gene || isNaN(aa)) return;

  const entry = correctedIndex[`${gene}_${aa}`];
  if (!entry) {
    showNotFound(`Position ${aa} is not in Fermon (corrected) ${gene}. Valid range: ${rangeText(correctedRange[gene])}.`);
    return;
  }
  showEntry(entry, "corrected");
}

function updateFromP() {
  const segment = document.getElementById("p_segment").value;
  const aa = parseInt(document.getElementById("p_pos").value);
  showResult("");

  if (!segment || isNaN(aa)) return;

  const entry = pIndex[`${segment}_${aa}`];
  if (!entry) {
    showNotFound(`Position ${aa} is not in ${segment}. Valid range: ${rangeText(pRange[segment])}.`);
    return;
  }
  showEntry(entry, "p");
}

/* ---------------------------------------------------------------------------
   Shareable links
   The address bar always reflects the last successful conversion, in the
   scheme the user converted from, e.g.
     ?nt=2389   ?original=VP1:12   ?corrected=VP3:236   ?p=P1:553
   Opening such a link fills in the form and converts on load. Users share a
   result by copying the address bar.
--------------------------------------------------------------------------- */

const LINK_PARAMS = {
  nt: { fields: ["nt"], updater: updateFromNucleotide },
  original: { fields: ["fermon_gene", "fermon_pos"], updater: updateFromFermonOld },
  corrected: { fields: ["new_fermon_gene", "new_fermon_pos"], updater: updateFromCorrected },
  p: { fields: ["p_segment", "p_pos"], updater: updateFromP },
};

function setShareUrl(entry, source) {
  let query = "";
  if (entry) {
    if (source === "nt") query = `?nt=${entry.nt}`;
    if (source === "original") query = `?original=${entry.fermon.gene}:${entry.fermon.aa}`;
    if (source === "corrected") query = `?corrected=${entry.corrected.gene}:${entry.corrected.aa}`;
    if (source === "p") query = `?p=${entry.p.segment}:${entry.p.aa}`;
  }
  try {
    history.replaceState(null, "", location.pathname + query + location.hash);
  } catch (e) {
    // Some browsers refuse to rewrite file:// URLs; links then just don't update.
  }
}

function applyLinkParams() {
  const params = new URLSearchParams(location.search);
  for (const name in LINK_PARAMS) {
    if (!params.has(name)) continue;
    const { fields, updater } = LINK_PARAMS[name];
    const values = params.get(name).split(":");
    fields.forEach((id, i) => { document.getElementById(id).value = (values[i] || "").trim(); });
    lastUpdater = updater;
    updater();
    if (document.getElementById("result").hidden) {
      showResult(`The link contains a position that could not be read: ${name}=${params.get(name)}.`, "warning");
    }
    return;
  }
}

/* ---------------------------------------------------------------------------
   Position marker in the genome figure
   The figure is loaded inline (instead of as <img>) so a marker can be drawn
   inside the protein box of the converted position. The boxes follow the
   original Fermon annotation (the hatched VP3 end sits at the start of the
   VP1 box) and are not drawn to scale, so the marker shows the relative
   position within its protein.
   Box ids come from images/evd68_genome.svg; if the figure is edited and an
   id changes, the marker is simply not shown for that protein.
--------------------------------------------------------------------------- */

const GENE_BOX_IDS = {
  VP4: "rect4", VP2: "rect8", VP3: "rect6", VP1: "rect10",
  "2A": "rect28", "2B": "rect29", "2C": "rect30",
  "3A": "rect33", "3B": "rect2", "3C": "rect31", "3D": "rect32",
};
const SVG_NS = "http://www.w3.org/2000/svg";
let genomeSvg = null;
let markedEntry = null;

function loadGenomeFigure() {
  const img = document.getElementById("genome-img");
  if (!img || !window.fetch || !window.DOMParser) return;
  fetch(img.currentSrc || img.src)
    .then((response) => {
      if (!response.ok) throw new Error(response.statusText);
      return response.text();
    })
    .then((text) => {
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      const svg = doc.documentElement;
      if (svg.nodeName !== "svg" || doc.querySelector("parsererror")) return;
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", img.alt);
      svg.classList.add("genome-svg");
      genomeSvg = document.importNode(svg, true);
      img.replaceWith(genomeSvg);
      if (markedEntry) drawMarker(markedEntry);
    })
    .catch(() => {
      // e.g. page opened from disk: keep the plain image, without marker.
    });
}

function svgEl(name, attrs) {
  const el = document.createElementNS(SVG_NS, name);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  return el;
}

function drawMarker(entry) {
  markedEntry = entry;
  const caption = document.getElementById("marker-caption");
  if (caption) caption.hidden = true;
  if (!genomeSvg) return;

  const previous = genomeSvg.querySelector("#position-marker");
  if (previous) previous.remove();
  if (!entry) return;

  const gene = entry.fermon.gene;
  const box = genomeSvg.querySelector(`#${GENE_BOX_IDS[gene]}`);
  const span = fermonNtRange[gene];
  if (!box || !span) return;

  const x0 = parseFloat(box.getAttribute("x"));
  const y0 = parseFloat(box.getAttribute("y"));
  const w = parseFloat(box.getAttribute("width"));
  const h = parseFloat(box.getAttribute("height"));
  const fraction = (entry.nt - span[0] + 0.5) / (span[1] - span[0] + 1);
  const x = x0 + fraction * w;
  const top = y0 - 9;
  const bottom = y0 + h + 4;

  const marker = svgEl("g", { id: "position-marker", "pointer-events": "none" });
  // White halo first so the indigo line stays visible on every box colour.
  marker.appendChild(svgEl("line", { x1: x, y1: top, x2: x, y2: bottom, stroke: "#ffffff", "stroke-width": 4 }));
  marker.appendChild(svgEl("line", { x1: x, y1: top, x2: x, y2: bottom, stroke: "#432ca1", "stroke-width": 2 }));
  marker.appendChild(svgEl("path", {
    d: `M ${x - 5} ${top - 7} L ${x + 5} ${top - 7} L ${x} ${top} Z`,
    fill: "#432ca1", stroke: "#ffffff", "stroke-width": 1,
  }));
  box.parentNode.appendChild(marker);

  if (caption) {
    caption.textContent =
      `Marker: nucleotide ${entry.nt}, ${gene} ${entry.fermon.aa} in Fermon (AY426531.1). ` +
      `Protein boxes are not drawn to scale, so the marker shows the position within the protein.`;
    caption.hidden = false;
  }
}

loadGenomeFigure();
applyLinkParams();
