import test from 'node:test';import assert from 'node:assert/strict';import {locate,counts,matching,frequencyKHz,toMHz} from '../web/model.mjs';
const b=[{low:0,high:1000,label:'0–1 MHz',services:'FIXED',regions:{BC:[17,2]}},{low:1000,high:2000,label:'1–2 MHz',services:'MOBILE',regions:{}}];
test('Half-open bounds and compatible units',()=>{assert.equal(locate(b,1,'MHz'),1);assert.equal(locate(b,.001,'GHz'),1);assert.equal(locate(b,'','MHz'),-1);assert.equal(locate(b,2,'MHz'),-1);});
test('Service search and empty regions',()=>{assert.deepEqual(matching(b,'mob'),[1]);assert.deepEqual(counts(b[0],{NS:'Nova Scotia',BC:'British Columbia'},1),[['BC',17,2],['NS',0,0]]);});

test('Equivalent decimal frequencies stay on the same side of a shared edge',()=>{
  const bands=[{low:4000,high:4063},{low:4063,high:4100}];
  assert.equal(locate(bands,'4.063','MHz'),1);
  assert.equal(locate(bands,'4.063e-3','GHz'),1);
  assert.equal(locate(bands,'4.062999999999999','MHz'),0);
  assert.equal(frequencyKHz('32.3','GHz'),32300000);
  assert.equal(toMHz(4063),4.063);
  assert.ok(Number.isNaN(frequencyKHz('0x34','MHz')));
});

import {atFraction,viewport,bandPath} from '../web/model.mjs';
test('zoom stays within the published boundaries and the far edge selects the last band',()=>{
  assert.deepEqual(viewport(100,5000,2000),[0,2000]);
  assert.deepEqual(viewport(1999,100,2000),[1900,2000]);
  assert.equal(atFraction([0,2000],0),0);
  assert.equal(locate(b,atFraction([0,2000],.5),'kHz'),1);
  assert.equal(locate(b,atFraction([0,2000],1),'kHz'),1);
  assert.equal(bandPath({low:8.3}),'./bands/8p3-khz/');
});

import {atlasURL} from '../web/model.mjs';
test('Atlas receives exact fractional kHz edges and the public province only',()=>{
  assert.equal(atlasURL('NS',{low:8.3,high:9}), 'https://coolcode.ca/spectrumatlas/?province=NS&lowKHz=8.3&highKHz=9');
});

import {cityAtlasURL,cityExamples} from '../web/model.mjs';
test('Every province and territory has a public city preset with the same exact band',()=>{
  assert.equal(Object.keys(cityExamples).length,13);
  const u=new URL(cityAtlasURL('NS',{low:8.3,high:9}));
  assert.equal(u.hash,'#compare');
  assert.deepEqual(Object.fromEntries(u.searchParams),{province:'NS',lowKHz:'8.3',highKHz:'9',city:'halifax',km:'25'});
});

import {sourceTotal,chooseSource,hasRecords} from '../web/model.mjs';
test('AM has broadcast records even when the terrestrial file has none',()=>{
  const band={low:535,high:1605,label:'535 - 1605 kHz',services:'BROADCASTING',regions:{},authorizations:{broadcast:{NS:[8,7]}}};
  assert.deepEqual(matching([band],'AM radio'),[0]);
  assert.equal(chooseSource(band),'broadcast');
  assert.equal(sourceTotal(band,'broadcast'),8);
  assert.equal(sourceTotal(band,'terrestrial'),0);
  assert.equal(hasRecords(band),true);
  assert.equal(chooseSource(band,'terrestrial'),'terrestrial');
  assert.equal(atlasURL('NS',band,'broadcast'),'https://coolcode.ca/spectrumatlas/?province=NS&lowKHz=535&highKHz=1605&kind=broadcast');
});

test('Radio searches match whole overlapping allocations, not arbitrary modulation substrings',()=>{
  const bands=[
    [10,30,'FIXED'],[30,100,'MOBILE'],[100,400,'FIXED'],[525,535,'BROADCASTING'],
    [535,1605,'BROADCASTING'],[1605,1705,'BROADCASTING'],[1705,3000,'FIXED'],
    [3000,6000,'FIXED'],[6000,7000,'BROADCASTING'],[7000,30000,'AMATEUR'],
    [30000,76000,'BROADCASTING'],[76000,108000,'BROADCASTING'],[108000,150000,'BROADCASTING']
  ].map(([low,high,services])=>({low,high,services}));
  assert.deepEqual(matching(bands,' AM   Radio '),[3,4,5]);
  assert.deepEqual(matching(bands,'fm radio'),[11]);
  assert.deepEqual(matching(bands,'short-wave'),[7,8,9]);
  assert.deepEqual(matching(bands,'Longwave radio'),[1,2]);
  assert.deepEqual(matching(bands,'amateur'),[9]);
});
