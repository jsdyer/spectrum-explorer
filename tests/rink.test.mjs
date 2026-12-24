import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {examples, iceMetres, distance, rinkScale, wavePath} from '../web/rink-model.mjs';
import {locate, toMHz} from '../web/model.mjs';

const bands = JSON.parse(readFileSync(new URL('../web/data/bands.json',import.meta.url)));

test('Toronto examples use the full 200 ft, not the distance between goal lines', ()=>{
  assert.equal(iceMetres,60.96);
  const am = rinkScale(590);
  assert.equal(am.mode,'wide');
  assert.equal(am.span,am.wavelength);
  assert.equal(distance(am.wavelength),'508.12 m');
  assert.equal((1/am.count).toFixed(2),'8.34');
  const fm = rinkScale(99100);
  assert.equal(fm.mode,'ice');
  assert.equal(fm.span,iceMetres);
  assert.equal(distance(fm.wavelength),'3.03 m');
  assert.equal(fm.count.toFixed(2),'20.15');
  assert.equal(rinkScale(198200).count,2*fm.count);
});

test('GPS and Wi-Fi insets retain their actual scale', ()=>{
  for (const [khz, spacing, count] of [[1575420,'19.03 cm','320.35'],[2412000,'12.43 cm','490.46']]) {
    const result = rinkScale(khz);
    assert.equal(result.mode,'close');
    assert.equal(result.span,1);
    assert.equal(distance(result.wavelength),spacing);
    assert.equal(result.count.toFixed(2),count);
    assert.ok(result.span/result.wavelength < 15);
  }
});

test('examples round trip through MHz and the current Canadian table', ()=>{
  for(const {khz} of examples) {
    const i = locate(bands,khz,'kHz');
    assert.ok(i>=0);
    assert.equal(locate(bands,toMHz(khz),'MHz'),i);
    assert.match(bands[i].services,khz<100000 ? /BROADCASTING/ :
      khz===1575420 ? /RADIONAVIGATION-SATELLITE/ : /MOBILE/);
  }
});

test('all nonzero band edges have a bounded drawing and all invalid inputs are refused', ()=>{
  for (const {high} of bands) {
    const {span,wavelength} = rinkScale(high);
    const path = wavePath(span/wavelength);
    assert.ok(path.startsWith('M0.00,'));
    assert.ok(path.includes('L800.00,'));
    assert.ok(path.split('L').length<=24*32+1);
    assert.doesNotMatch(path,/NaN|Infinity/);
  }
  for(const input of [-1,NaN,0,Infinity,null,Number.MIN_VALUE]) assert.equal(rinkScale(input),null);
  assert.equal(wavePath(25),'');
  assert.ok(wavePath(.25).endsWith('L800.00,-48.00'));
});
