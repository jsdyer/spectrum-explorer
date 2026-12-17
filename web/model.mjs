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
  if (/^(am|am radio|medium wave|mediumwave)$/.test(q)) return bands.map((b,i)=>[b,i]).filter(([b])=>b.low<1705&&b.high>525&&/BROADCASTING/i.test(b.services)).map(([,i])=>i);
  return bands.map((b,i)=>[b,i]).filter(([b])=>(b.services+' '+b.label).toLowerCase().includes(q)).map(([,i])=>i);
}
export const sourceLabels={terrestrial:'Terrestrial spectrum sites',broadcast:'Broadcasting (AM, FM, TV)',fixed:'Fixed radio',landmobile:'Land mobile',aero:'Aeronautical',maritime:'Maritime',satellite:'Satellite earth stations'};
export function sourceRegions(band,kind) { return kind==='terrestrial'?band.regions:(band.authorizations?.[kind]||{}); }
export function sourceTotal(band,kind) { return Object.values(sourceRegions(band,kind)).reduce((sum,[n])=>sum+n,0); }
export const hasRecords=band=>Object.keys(sourceLabels).some(kind=>sourceTotal(band,kind)>0);
export function chooseSource(band,requested='auto') {
  if(Object.hasOwn(sourceLabels,requested))return requested;
  return Object.keys(sourceLabels).find(kind=>sourceTotal(band,kind)>0)||'terrestrial';
}
export function counts(band,regions,metric) {
  return Object.keys(regions).map(k=>[k,...(band.regions[k]||[0,0])]).sort((a,b)=>b[1+metric]-a[1+metric]||regions[a[0]].localeCompare(regions[b[0]]));
}

export const lanes=[
  ['Broadcast',/BROADCASTING/i,'#bf6a31'],
  ['Amateur',/AMATEUR/i,'#8a549d'],
  ['Mobile',/MOBILE/i,'#137d75'],
  ['Fixed',/FIXED/i,'#3267a4'],
  ['Satellite',/SATELLITE/i,'#986817'],
  ['Radio astronomy',/RADIO ASTRONOMY/i,'#ad4260']
];
export function viewport(center,width,maximum) {
  const span=Math.min(maximum,Math.max(.001,width));
  const low=Math.max(0,Math.min(maximum-span,center-span/2));
  return [low,Math.min(maximum,low+span)];
}
export function atFraction([low,high],fraction) {
  const x=low+(high-low)*Math.max(0,Math.min(1,fraction));
  return x>=high ? high-Math.max(Number.EPSILON*high,Number.MIN_VALUE) : x;
}
export function bandPath(b) {
  return './bands/'+String(b.low).replace('.','p')+'-khz/';
}

export function atlasURL(province,band,kind='terrestrial') {
  const query=new URLSearchParams({province,lowKHz:band.low,highKHz:band.high});
  if(kind!=='terrestrial')query.set('kind',kind);
  return 'https://coolcode.ca/spectrumatlas/?'+query;
}

// Public city presets in Spectrum Atlas. No visitor location is needed.
export const cityExamples = {
  BC:['langley','Langley'], NS:['halifax','Halifax'], AB:['ab','Edmonton'],
  MB:['mb','Winnipeg'], NB:['nb','Fredericton'], NL:['nl','St. John’s'],
  NT:['nt','Yellowknife'], NU:['nu','Iqaluit'], ON:['on','Toronto'],
  PE:['pe','Charlottetown'], QC:['qc','Montréal'], SK:['sk','Regina'], YT:['yt','Whitehorse']
};

export function cityAtlasURL(province,band,kind='terrestrial') {
  const url=new URL(atlasURL(province,band,kind));
  url.searchParams.set('city',cityExamples[province][0]);
  url.searchParams.set('km','25');
  url.hash='compare';
  return url.href;
}

// All values here use the selected frequency, not the range of a receiver.
export function receiverReadout(band,khz){
  if(!band || !Number.isFinite(khz) || khz<band.low || khz>=band.high) return null;
  const [unit,scale]=khz>=1e6 ? ['GHz',1e6] : khz>=1000 ? ['MHz',1000] : ['kHz',1];
  const label=n=>(n/scale).toLocaleString('en-CA',{maximumSignificantDigits:12})+' '+unit;
  const metres=299792.458/khz;
  const [length,u]=metres<.01?[metres*1000,'mm']:metres<1?[metres*100,'cm']:metres>=1000?[metres/1000,'km']:[metres,'m'];
  return {unit,frequency:label(khz),low:label(band.low),high:label(band.high),
    position:(khz-band.low)/(band.high-band.low)*100,
    wavelength: Number.isFinite(length)?'λ ≈ '+length.toLocaleString('en-CA',{maximumSignificantDigits:4})+' '+u:'',
    services:band.services.split(';').map(s=>s.replace(/\[.*?\]/g,'').trim()).filter(Boolean).join(' · ')};
}
