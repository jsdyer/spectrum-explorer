import { locate, matching } from "./model.mjs";

// Directory rows may be in frequency order or ranked by local record count.
export function matchingBands(bands, query, withRecords = false) {
  const text = query.trim();
  const frequency = /^((?:\d+\.?\d*|\.\d+))\s*([kmg]?hz)?$/i.exec(text);
  let indices;
  if (frequency) {
    const unit = (frequency[2] || "mhz").toLowerCase();
    const units = { khz: "kHz", mhz: "MHz", ghz: "GHz" };
    const value = unit === "hz" ? frequency[1] + "e-3" : frequency[1];
    const index = locate(bands, value, units[unit] || "kHz");
    indices = index === -1 ? [] : [index];
  } else {
    indices = matching(bands, text);
  }
  return withRecords ? indices.filter(i => bands[i].count > 0) : indices;
}
