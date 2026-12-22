import { matchingBands } from "./band-match.mjs";

const query = document.querySelector("#band-query");
const withRecords = document.querySelector("#with-records");
const status = document.querySelector("#band-results");
const groups = document.querySelectorAll(".band-group");
const regions = document.querySelector("details#regions");
const bands = Array.from(document.querySelectorAll("[data-low]"), node => {
  const row = node.closest("tr, li");
  const note = node.querySelector("small");
  return {
    row, note,
    label: node.querySelector("a").textContent,
    services: (note ?? row.lastElementChild).textContent,
    low: Number(node.dataset.low),
    high: Number(node.dataset.high),
    count: Number(node.dataset.records),
  };
});

function filter(resetScroll = true) {
  const term = query.value.trim();
  const visible = new Set(matchingBands(bands, term, withRecords?.checked));
  bands.forEach(({row, note}, i) => {
    row.hidden = !visible.has(i);
    if (note) note.hidden = !term;
  });
  for (const group of groups) {
    group.hidden = !group.querySelector("li:not([hidden])");
  }
  if (withRecords) {
    const table = document.querySelector(".scroll");
    table.hidden = !visible.size;
    if (resetScroll) table.scrollTop = 0;
  }
  status.textContent = visible.size
    ? `${visible.size} of ${bands.length} bands`
    : "No matching bands. Try a different frequency or service, or clear the filters.";
}

function clear() {
  query.value = "";
  if (withRecords) withRecords.checked = false;
  filter();
}

query.addEventListener("input", filter);
withRecords?.addEventListener("change", filter);
document.querySelector("#band-reset").addEventListener("click", () => {
  clear();
  query.focus();
});
for (const button of document.querySelectorAll(".band-presets button")) {
  button.addEventListener("click", () => {
    query.value = button.textContent;
    filter();
  });
}

// Restore a hidden group before the browser follows an in-page link.
for (const link of document.querySelectorAll('.field-links a[href^="#"]')) {
  link.addEventListener("click", () => {
    if (link.hash === "#regions" && regions) regions.open = true;
    else clear();
  });
}
if (regions && location.hash === "#regions") regions.open = true;
document.querySelector(".band-search").hidden = false;
filter(false);
