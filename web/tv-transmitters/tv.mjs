import { results } from "./model.mjs";
const el = (id) => document.getElementById(id);
async function initialize() {
  const response = await fetch("./stations.json");
  if (!response.ok) throw Error("Station file unavailable");
  const data = await response.json();
  function draw() {
    const matches = results(
      data.stations,
      el("lat").valueAsNumber,
      el("lon").valueAsNumber,
      el("radius").valueAsNumber,
      el("mode").value,
    );
    el("station-rows").replaceChildren(
      ...matches.map(({ row, km, bearing }) => {
        const tr = document.createElement("tr");
        [
          row[0],
          `${row[2]}, ${row[1]}`,
          row[3],
          row[4],
          km.toFixed(1),
          bearing === null ? "At transmitter" : `${Math.round(bearing) % 360}°`,
        ].forEach((value, i) => {
          const cell = document.createElement(i === 0 ? "th" : "td");
          if (i === 0) cell.scope = "row";
          cell.textContent = value;
          tr.append(cell);
        });
        return tr;
      }),
    );
    el("station-status").textContent =
      `${matches.length} operating station ${matches.length === 1 ? "record" : "records"} within ${el("radius").value} km. Bearings are relative to true north.`;
  }
  function choose(name) {
    [el("lat").value, el("lon").value] = data.examples[name];
    draw();
  }
  for (const name of ["Halifax", "Vancouver"])
    el(name.toLowerCase()).addEventListener("click", () => choose(name));
  el("receiver").addEventListener("submit", (event) => {
    event.preventDefault();
    draw();
  });
  choose("Halifax");
}
initialize().catch(() => {
  el("station-status").textContent =
    "The station file could not be loaded. The worked examples and ISED source are available below.";
});
