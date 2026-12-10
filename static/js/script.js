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

// Shows (or hides, when message is empty) the result box with a Bootstrap
// alert style, so the box is never rendered as an empty coloured bar.
function showResult(message, kind = "info", isHtml = false) {
  const resultDiv = document.getElementById("result");
  if (!message) {
    resultDiv.hidden = true;
    resultDiv.className = "";
    resultDiv.textContent = "";
    return;
  }
  resultDiv.className = `alert alert-${kind}`;
  if (isHtml) resultDiv.innerHTML = message;
  else resultDiv.textContent = message;
  resultDiv.hidden = false;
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

function describeEntry(entry) {
  const { fermon, corrected, p } = entry;
  const unchanged = fermon.gene === corrected.gene && fermon.aa === corrected.aa;

  let html = `Nucleotide <strong>${entry.nt}</strong> → `;
  html += `<strong>${p.segment} ${p.aa}</strong> → `;
  if (unchanged) {
    html += `<strong>${fermon.gene} ${fermon.aa}</strong> (unchanged)`;
  } else {
    html += `Fermon (GenBank): <strong>${fermon.gene} ${fermon.aa}</strong> → Fermon (Corrected): <strong>${corrected.gene} ${corrected.aa}</strong>`;
  }
  return html;
}

function clearForm() {
  document.getElementById("conversionForm").reset();
  showResult("");

  // Explicitly clear all manually filled fields
  document.getElementById("nt").value = "";
  document.getElementById("fermon_gene").value = "Select Gene";
  document.getElementById("fermon_pos").value = "";
  document.getElementById("new_fermon_gene").value = "Select Gene";
  document.getElementById("new_fermon_pos").value = "";
  document.getElementById("p_segment").value = "Select Segment";
  document.getElementById("p_pos").value = "";
}

function updateFromNucleotide() {
  const nt = parseInt(document.getElementById("nt").value);
  showResult("");

  if (isNaN(nt)) return;

  const entry = lookup[`nt_${nt}`];
  if (!entry) {
    showResult(`Nucleotide ${nt} is outside the coding region. Valid range: ${rangeText(ntRange)}.`, "warning");
    return;
  }

  populateFromEntry(entry);
  showResult(describeEntry(entry), "info", true);
}

function updateFromFermonOld() {
  const gene = document.getElementById("fermon_gene").value;
  const aa = parseInt(document.getElementById("fermon_pos").value);
  showResult("");

  if (!gene || isNaN(aa)) return;

  const entry = fermonIndex[`${gene}_${aa}`];
  if (!entry) {
    showResult(`Position ${aa} is not in Fermon (GenBank) ${gene}. Valid range: ${rangeText(fermonRange[gene])}.`, "warning");
    return;
  }

  populateFromEntry(entry);
  showResult(describeEntry(entry), "info", true);
}

function updateFromCorrected() {
  const gene = document.getElementById("new_fermon_gene").value;
  const aa = parseInt(document.getElementById("new_fermon_pos").value);
  showResult("");

  if (!gene || isNaN(aa)) return;

  const entry = correctedIndex[`${gene}_${aa}`];
  if (!entry) {
    showResult(`Position ${aa} is not in Fermon (Corrected) ${gene}. Valid range: ${rangeText(correctedRange[gene])}.`, "warning");
    return;
  }

  populateFromEntry(entry);
  showResult(describeEntry(entry), "info", true);
}

function updateFromP() {
  const segment = document.getElementById("p_segment").value;
  const aa = parseInt(document.getElementById("p_pos").value);
  showResult("");

  if (!segment || isNaN(aa)) return;

  const entry = pIndex[`${segment}_${aa}`];
  if (!entry) {
    showResult(`Position ${aa} is not in ${segment}. Valid range: ${rangeText(pRange[segment])}.`, "warning");
    return;
  }

  populateFromEntry(entry);
  showResult(describeEntry(entry), "info", true);
}
