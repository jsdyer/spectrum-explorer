import test from 'node:test';
import assert from 'node:assert/strict';
import {mapURL,cityPreset,dialFrequency,stepFrequency} from '../web/tuning.mjs';
const band={low:14000,high:14250};
test('a dial stays inside its allocation, a step can cross it',()=>{
  assert.equal(dialFrequency(band,0),14000);
  assert.equal(dialFrequency(band,800),14200);
  assert.equal(dialFrequency(band,1000),14249.75);
  assert.equal(stepFrequency(14249.9,.1,300000000),14250);
  assert.equal(stepFrequency(.1,-.1,300000000),0);
  assert.equal(stepFrequency(0,-.1,300000000),null);
  assert.equal(stepFrequency(299999000,1000,300000000),null);
});
test('map keeps exact tuning and a compatible public city only',()=>{
  const preset=cityPreset(new URLSearchParams('city=halifax&km=15&q=private'),'NS');
  assert.equal(mapURL('NS',band,'fixed',14200,preset),'https://coolcode.ca/spectrumatlas/?province=NS&lowKHz=14000&highKHz=14250&kind=fixed&mhz=14.2&city=halifax&km=15#map-label');
  assert.equal(mapURL('BC',band,'terrestrial',14250,preset),'https://coolcode.ca/spectrumatlas/?province=BC&lowKHz=14000&highKHz=14250#map-label');
  for (const city of ['private','constructor','victoria','halifax&city=sydney']) assert.equal(cityPreset(new URLSearchParams('city='+city),'NS'),null);
});
