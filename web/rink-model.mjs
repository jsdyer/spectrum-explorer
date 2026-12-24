// NHL Rule 1.2. kHz inputs use the same unit as the Canadian allocation table.
export const iceMetres = 200 * .3048;
export const examples = [
  {khz:590, name:'AM radio', note:'Imagine listening to a game on Toronto’s 590 AM. Even eight rinks end to end would fall short of a single wavelength.',
    source:'CRTC 96-659', url:'https://crtc.gc.ca/eng/archive/1996/db96-659.htm'},
  {khz:99100, name:'FM radio', note:'Take Toronto’s 99.1 FM. Walk from one gold peak to the next and you’ve covered about three metres. Now try AM.',
    source:'CRTC 2011-369', url:'https://crtc.gc.ca/eng/archive/2011/2011-369.htm'},
  {khz:1575420, name:'GPS', note:'Think of the GPS signal your phone can pick up from space. Almost 16 of these L1 wavelengths fit into one at 99.1 FM.',
    source:'GPS L1 specification', url:'https://www.gps.gov/sites/default/files/2025-07/IS-GPS-200N.pdf#page=33'},
  {khz:2412000, name:'Wi-Fi', note:'Take channel 1 on a 2.4 GHz router. At the channel centre, about eight wavelengths fit into a single metre.',
    source:'Cisco channel plan', url:'https://www.cisco.com/en/US/docs/solutions/Enterprise/Mobility/emob30dg/RFDesign.pdf#page=3'}
];

export function rinkScale(khz) {
  if (!Number.isFinite(khz) || khz <= 0) return null;
  const wavelength = 299792.458 / khz;
  const count = iceMetres / wavelength;
  if (!(count > 0) || !Number.isFinite(1/count) || !Number.isFinite(count)) return null;
  // Keep crests distinct even on a small display. Never compress a dense
  // wave into a different frequency and label it as a full length of ice.
  if (count > 24) {
    let span = 10;
    while (span / wavelength > 15) span /= 10;
    return {wavelength, count, span, mode:'close'};
  }
  return {wavelength, count, span:count < 1 ? wavelength : iceMetres, mode:count < 1 ? 'wide' : 'ice'};
}

export function distance(m) {
  const [value,unit] = m >= 1000 ? [m/1000,'km'] : m >= 1 ? [m,'m'] : m >= .01 ? [m*100,'cm'] : [m*1000,'mm'];
  return (value >= 1e8 ? value.toExponential(2) : value.toLocaleString('en-CA',{maximumFractionDigits:2}))+' '+unit;
}

// One static spatial snapshot in 800 drawing units. The stroke height is
// illustrative. The horizontal scale is set by the labelled span.
export function wavePath(cycles) {
  if (!(cycles > 0 && cycles <= 24)) return '';
  const steps = Math.max(16, Math.ceil(32 * cycles));
  const points = [];
  for (let j = 0; j <= steps; j++) {
    const x = j/steps;
    points.push((x*800).toFixed(2)+','+(-48*Math.sin(2*Math.PI*cycles*x)).toFixed(2));
  }
  return 'M'+points.join('L');
}
