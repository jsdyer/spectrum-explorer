import { results } from "../tv-transmitters/model.mjs";
import { drawDial } from "./dial.mjs";

const el = (id) => document.getElementById("ac-" + id);
const canvas = document.querySelector(".ac-canvas");
const cityButtons = [...document.querySelectorAll("[data-ac-city]")];
const presetStations = { Halifax: "CBHT-DT", Vancouver: "CBUT-DT" };
const compassPoints = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const rounded = (degrees) => ((Math.round(degrees) % 360) + 360) % 360;
let edition;
let matches = [];
let bearings = new Set();
let target = null;
let heading = null;

function redraw() {
  drawDial(canvas, heading, bearings, target);
}

function setHeading(degrees) {
  heading = target === null ? null : rounded(degrees);
  el("align").disabled = el("range").disabled = heading === null;
  if (heading === null) {
    el("angle").textContent = "—";
    el("range").removeAttribute("aria-valuetext");
    el("offset").textContent = matches.length
      ? "At transmitter coordinates"
      : "";
  } else {
    const point = compassPoints[Math.round(heading / 45) % 8];
    el("range").value = String(heading);
    el("range").setAttribute(
      "aria-valuetext",
      heading + " degrees true, " + point,
    );
    el("angle").textContent = String(heading).padStart(3, "0") + "° " + point;
    const offset = ((target - heading + 540) % 360) - 180;
    el("offset").textContent =
      offset === 0
        ? "On station bearing"
        : Math.abs(offset) +
          "° " +
          (offset > 0 ? "clockwise" : "counterclockwise") +
          " to station";
  }
  redraw();
}

function chooseStation() {
  const selected = matches[el("station").selectedIndex];
  target =
    selected && selected.bearing !== null ? rounded(selected.bearing) : null;
  el("rf").textContent = selected ? selected.row[3] : "—";
  el("km").textContent = selected ? selected.km.toFixed(1) + " km" : "—";
  el("bearing").textContent = target === null ? "—" : target + "°";
  setHeading(target);
}

function showStations(name = "") {
  const lat = el("lat").valueAsNumber,
    lon = el("lon").valueAsNumber;
  const radius = el("radius").valueAsNumber;
  matches = results(edition.stations, lat, lon, radius, "Digital");
  bearings = new Set(
    matches
      .filter(({ bearing }) => bearing !== null)
      .map(({ bearing }) => rounded(bearing)),
  );
  el("station").replaceChildren(
    ...matches.map(
      ({ row }) =>
        new Option(
          row[0] + " · " + row[2] + ", " + row[1] + " · RF " + row[3],
          row[0],
        ),
    ),
  );
  cityButtons.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.acCity === name)),
  );
  el("station").disabled = matches.length === 0;
  if (matches.length) {
    const preferred = matches.findIndex(
      ({ row }) => row[0] === presetStations[name],
    );
    el("station").selectedIndex = Math.max(0, preferred);
  } else {
    el("station").add(new Option("No stations in this radius", ""));
  }
  const location = name || "Chosen point";
  el("status").textContent =
    location +
    " · " +
    matches.length +
    " operating digital TV " +
    (matches.length === 1 ? "assignment" : "assignments") +
    " within " +
    radius +
    " km." +
    (matches.length === 0
      ? " Try a larger radius or change the receiving point."
      : "");
  chooseStation();
}

function chooseCity(name) {
  [el("lat").value, el("lon").value] = edition.examples[name];
  el("radius").value = 90;
  showStations(name);
}

function turn(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  if (Math.hypot(x, y) > 6) setHeading((Math.atan2(x, -y) * 180) / Math.PI);
}

async function start() {
  const response = await fetch("../tv-transmitters/stations.json");
  if (!response.ok) throw Error("Station data unavailable");
  edition = await response.json();
  chooseCity("Halifax");
  el("controls").disabled = false;
}

canvas.addEventListener("pointerdown", (event) => {
  if (heading === null || !event.isPrimary || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  turn(event);
});
canvas.addEventListener("pointermove", (event) => {
  if (canvas.hasPointerCapture(event.pointerId)) turn(event);
});
for (const type of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(type, (event) => {
    if (canvas.hasPointerCapture(event.pointerId))
      canvas.releasePointerCapture(event.pointerId);
  });
}
cityButtons.forEach((button) =>
  button.addEventListener("click", () => chooseCity(button.dataset.acCity)),
);
el("custom").addEventListener("submit", (event) => {
  event.preventDefault();
  showStations();
});
el("station").addEventListener("change", chooseStation);
el("range").addEventListener("input", () =>
  setHeading(el("range").valueAsNumber),
);
el("align").addEventListener("click", () => setHeading(target));
if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(canvas);
else window.addEventListener("resize", redraw);
start().catch(() => {
  el("status").textContent =
    "The TV station file could not be loaded. The dated examples below remain available.";
  redraw();
});
