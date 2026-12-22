import {atlasURL,cityExamples,toMHz} from './model.mjs?v=twenty-metres';

// Never carry a typed location or arbitrary query through to the other tool.
const cities = new Map(Object.entries(cityExamples).map(([code,[city]])=>[city,code]));
for (const city of ['vancouver','kelowna','victoria']) cities.set(city,'BC');
for (const city of ['sydney','yarmouth']) cities.set(city,'NS');
export function cityPreset(params,province) {
  const city=params.get('city'),km=Number(params.get('km'));
  if (cities.get(city)!==province || !city || params.getAll('city').length!==1) return null;
  return {city,km:km>=.1 && km<=1000 ? km : 25};
}

export function mapURL(province,band,kind,khz,preset) {
  const url=new URL(atlasURL(province,band,kind));
  if (khz>=band.low && khz<band.high) url.searchParams.set('mhz',toMHz(khz));
  if (preset && cities.get(preset.city)===province) {
    url.searchParams.set('city',preset.city);
    url.searchParams.set('km',preset.km);
  }
  url.hash='map-label';
  return url.href;
}

// The upper allocation edge is excluded. Crossing it requires a deliberate step.
export function dialFrequency({low,high},tick) {
  const x=low+(high-low)*Math.min(999,Math.max(0,tick))/1000;
  return Number(x.toPrecision(14));
}

export function stepFrequency(khz,delta,limit){
  const next=Number((khz+delta).toPrecision(15));
  return next>=0 && next<limit ? next : null;
}
