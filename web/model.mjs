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
// Search windows in kHz. AM and FM are broadcast uses, while a wave
// range can also include non-broadcast allocations. Never trim the actual
// allocation or the counts when only part of it overlaps a search window.
const radioRanges=[
  {names:['am','am radio','am broadcast','am broadcasting','medium wave','mediumwave'],
    low:525,high:1705,example:600,broadcast:true,label:'AM broadcasting'},
  {names:['fm','fm radio','fm broadcast','fm broadcasting'],
    low:88000,high:108000,example:100000,broadcast:true,label:'FM radio · 88.1–107.9 MHz channel centres'},
  {names:['ham','ham radio','amateur','amateur radio','rac','rac band plans','band plans'],
    service:/amateur/i,example:146520,label:'Amateur services in the allocation table'},
  {names:['20m','20 m','20 metre','20 metres','20 meter','20 meters','20 m band','20m band','20 metre band','20 meter band'],
    low:14000,high:14350,example:14200,label:'20 m · 14.000–14.350 MHz'},
  {names:['2m','2 m','2 metre','2 metres','2 meter','2 meters','fm calling','simplex'],
    low:144000,high:148000,example:146520,label:'2 m · 144–148 MHz'},
  {names:['aprs'],low:144000,high:148000,example:144390,label:'2 m · APRS example'},
  {names:['70cm','70 cm'],low:430000,high:450000,example:446000,label:'70 cm · 430–450 MHz'},
  {names:['shortwave','short wave','shortwave radio','short wave radio','hf'],
    low:3000,high:30000,example:6000,label:'Shortwave · 3–30 MHz, all services'},
  {names:['longwave','long wave','longwave radio','long wave radio','lf'],
    low:30,high:300,example:150,label:'Longwave · 30–300 kHz, all services'}
];
export function radioRange(term){
  const name=term.trim().toLowerCase().replace(/[\s-]+/g,' ');
  return radioRanges.find(range=>range.names.includes(name));
}
export function matching(bands,term) {
  const q=term.trim().toLowerCase();
  const range=radioRange(q);
  if(range?.service)return bands.flatMap((b,i)=>range.service.test(b.services) ? [i] : []);
  if(range)return bands.flatMap((b,i)=>
    b.low<range.high && b.high>range.low && (!range.broadcast || /BROADCASTING/i.test(b.services)) ? [i] : []);
  return bands.map((b,i)=>[b,i]).filter(([b])=>(b.services+' '+b.label).toLowerCase().includes(q)).map(([,i])=>i);
}
// Only show the two-service comparison while the loaded allocation table
// supports it. A new edition can move the breakpoint or change the services.
export function twentyMetres(bands) {
  const {low, high}=radioRange('20 m');
  const matchingBands=matching(bands,'20 m').map(i=>bands[i]);
  const [lower,upper]=matchingBands;
  if (matchingBands.length!==2 || lower.low!==low || lower.high!==upper.low || upper.high!==high ||
    lower.services!=='AMATEUR; AMATEUR-SATELLITE' || upper.services!=='AMATEUR') return null;
  return {low, high, split:upper.low, splitPercent:100*(upper.low-low)/(high-low)};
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
