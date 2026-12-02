const rad = (n) => (n * Math.PI) / 180;
export function direction(lat, lon, toLat, toLon) {
  const a = rad(lat),
    b = rad(toLat),
    delta = rad(toLon - lon);
  const h =
    Math.sin((b - a) / 2) ** 2 +
    Math.cos(a) * Math.cos(b) * Math.sin(delta / 2) ** 2;
  const km = 12742.0176 * Math.asin(Math.sqrt(Math.min(1, h)));
  const degrees =
    (Math.atan2(
      Math.sin(delta) * Math.cos(b),
      Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta),
    ) *
      180) /
    Math.PI;
  return { km, bearing: km < 0.000001 ? null : (degrees + 360) % 360 };
}
export function results(stations, lat, lon, radius, mode) {
  return stations
    .filter((row) => mode === "All" || row[4] === mode)
    .map((row) => ({ row, ...direction(lat, lon, row[5], row[6]) }))
    .filter((s) => s.km <= radius)
    .sort((a, b) => a.km - b.km || a.row[0].localeCompare(b.row[0]));
}
