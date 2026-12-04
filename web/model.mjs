// Move the decimal point before conversion to binary so an exact lower
// boundary such as 4.063 MHz stays in the same band in every unit.
function shift(value, places) {
  const match = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:e([+-]?\d+))?$/i.exec(String(value).trim());
  return match ? Number(match[1] + 'e' + (Number(match[2] || 0) + places)) : NaN;
}
export function frequencyKHz(value, unit) {
  return shift(value, {kHz:0, MHz:3, GHz:6}[unit]);
}
export const toMHz = khz => shift(khz,-3);

export function locate(bands,value,unit) {
  const n=frequencyKHz(value,unit);
  return Number.isFinite(n)?bands.findIndex(b=>b.low<=n && n<b.high):-1;
}
export function matching(bands,term) {
  const q=term.trim().toLowerCase();
  return bands.map((b,i)=>[b,i]).filter(([b])=>(b.services+' '+b.label).toLowerCase().includes(q)).map(([,i])=>i);
}
export function counts(band,regions,metric) {
  return Object.keys(regions).map(k=>[k,...(band.regions[k]||[0,0])]).sort((a,b)=>b[1+metric]-a[1+metric]||regions[a[0]].localeCompare(regions[b[0]]));
}
