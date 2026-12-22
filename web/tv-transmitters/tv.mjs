import { results } from "./model.mjs";
const el = (id) => document.getElementById(id);
async function initialize() {
  const response = await fetch("./stations.json");
  if (!response.ok) throw Error("Station file unavailable");
  const data = await response.json();
  const receiver = el("receiver");
  function draw() {
    if (!receiver.reportValidity()) return;
    for (const city of ["Halifax", "Vancouver"]) {
      const [lat, lon] = data.examples[city];
      const active = el("lat").valueAsNumber === lat && el("lon").valueAsNumber === lon;
      el(city.toLowerCase()).setAttribute("aria-pressed", String(active));
    }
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
  receiver.addEventListener("input", () => {
    el("station-rows").replaceChildren();
    el("station-status").textContent = "Select Find stations to update the results.";
    for (const city of ["halifax", "vancouver"]) el(city).removeAttribute("aria-pressed");
  });
  receiver.addEventListener("submit", (event) => {
    event.preventDefault();
    draw();
  });
  choose("Halifax");
}
initialize().catch(() => {
  el("station-status").textContent =
    "The station file could not be loaded. The worked examples and ISED source are available below.";
});
