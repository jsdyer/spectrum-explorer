const rad = (degrees) => (degrees * Math.PI) / 180;

// The dial's radius encodes no distance: every diamond marks a true bearing.
export function drawDial(canvas, heading, bearings, selectedBearing) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 1) return;
  const side = Math.round(rect.width * Math.min(devicePixelRatio || 1, 3));
  if (canvas.width !== side || canvas.height !== side)
    canvas.width = canvas.height = side;
  ctx.setTransform(side / 416, 0, 0, side / 416, 0, 0);
  ctx.clearRect(0, 0, 416, 416);
  ctx.save();
  ctx.translate(208, 208);
  function spot(deg, r) {
    return [Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r];
  }
  function line(a, b, stroke, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function ring(r, stroke, width = 1) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function fillShape(points, fill) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach((p) => ctx.lineTo(...p));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function text(value, xy, color, size, weight = 500) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + 'px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(value, ...xy);
  }
  // Fine radial grid with a solid index at every ten degrees.
  const bed = ctx.createRadialGradient(0, 0, 12, 0, 0, 188);
  bed.addColorStop(0, "#163a43");
  bed.addColorStop(0.61, "#122f38");
  bed.addColorStop(1, "#0b202a");
  ctx.beginPath();
  ctx.arc(0, 0, 185, 0, Math.PI * 2);
  ctx.fillStyle = bed;
  ctx.fill();
  ring(185, "#42606a", 1.5);
  ring(180, "#223e48");
  ring(157, "#64818a");
  [42, 82, 122].forEach((r) => {
    ctx.setLineDash([1.3, 4]);
    ring(r, "#497179");
    ctx.setLineDash([]);
  });
  for (let deg = 0; deg < 360; deg += 15) {
    line(
      spot(deg, 13),
      spot(deg, 157),
      deg % 90 === 0 ? "#486770" : "#284750",
      deg % 90 === 0 ? 1 : 0.65,
    );
  }
  for (let deg = 0; deg < 360; deg += 2) {
    const major = deg % 10 === 0;
    line(
      spot(deg, major ? 162 : 168),
      spot(deg, 173),
      major ? "#8ea9aa" : "#4a6972",
      major ? 1.45 : 0.8,
    );
  }
  ["N", "E", "S", "W"].forEach((s, i) =>
    text(s, spot(i * 90, 197), i === 0 ? "#a7f0df" : "#d5e4de", 15, 700),
  );
  for (let deg = 30; deg < 360; deg += 30) {
    if (deg % 90 !== 0)
      text(String(deg).padStart(3, "0"), spot(deg, 143), "#849fa2", 8.7);
  }
  fillShape(
    [
      [-3.6, -178],
      [3.6, -178],
      [0, -184],
    ],
    "#9cddd4",
  );

  function marker(bearing, active) {
    ctx.save();
    ctx.rotate(rad(bearing));
    const color = active ? "#a0eee0" : "#69b6b4";
    ctx.setLineDash(active ? [] : [3, 4]);
    line([0, -14], [0, -154], color, active ? 1.85 : 1);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, -162);
    ctx.lineTo(4.5, -156);
    ctx.lineTo(0, -150);
    ctx.lineTo(-4.5, -156);
    ctx.closePath();
    ctx.fillStyle = active ? color : "#152f38";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  bearings.forEach((b) => {
    if (b !== selectedBearing) marker(b, false);
  });
  if (selectedBearing !== null) marker(selectedBearing, true);
  // The asymmetric two-tone needle distinguishes the pointed aiming end from the tail.
  if (heading !== null) {
    ctx.save();
    ctx.rotate(rad(heading));
    ctx.shadowColor = "#061017";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    fillShape(
      [
        [0, -136],
        [8.5, -15],
        [5, 7],
        [2.5, 54],
        [-2.5, 54],
        [-5, 7],
        [-8.5, -15],
      ],
      "#e5a252",
    );
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    fillShape(
      [
        [0, -136],
        [0, 4],
        [-8.5, -15],
      ],
      "#ffd28b",
    );
    fillShape(
      [
        [0, 4],
        [5, 7],
        [2.5, 54],
        [-2.5, 54],
      ],
      "#98764d",
    );
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, 2 * Math.PI);
  ctx.fillStyle = "#12232c";
  ctx.fill();
  ring(11, "#d8aa62", 1.5);
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, 2 * Math.PI);
  ctx.fillStyle = "#ffca7d";
  ctx.fill();
  ctx.restore();
}
