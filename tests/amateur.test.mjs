import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {amateurGuide,examples,schedule} from '../web/amateur.mjs';
import {frequencyKHz,locate,matching,radioRange,receiverReadout,twentyMetres} from '../web/model.mjs';

const bands=JSON.parse(readFileSync(new URL('../web/data/bands.json',import.meta.url)));
const at=khz=>bands[locate(bands,khz,'kHz')];

test('Schedule I covers all 40 source items, with exact centres and half-open bands',()=>{
  assert.equal(schedule.length,40);
  for (const [i,[item,low,high,bw,code]] of schedule.entries()){
    assert.equal(item,i+1);
    assert.ok(i===0 || (schedule[i-1][2] ?? schedule[i-1][1]) <= low);
    const g=amateurGuide(low);
    assert.equal(g.item,item);
    assert.equal(g.bandwidth,bw);
    assert.equal(!!g.condition,!!code);
    assert.equal(g.qualifications==='Basic',item>=17);
    if (high!==null){
      assert.ok(low<high);
      assert.equal(amateurGuide(high-.001).item,item);
      assert.notEqual(amateurGuide(high)?.item,item);
    } else {
      assert.equal(amateurGuide(low-.001),null);
      assert.equal(amateurGuide(low+.001),null);
    }
  }
  for(const invalid of [NaN,Infinity,-1,'146520',null,0,148000,3500000,3550000])
    assert.equal(amateurGuide(invalid),null);
});

test('RBR-4 references and service wording are independent, including C21 and 5.561A',()=>{
  const channels=schedule.filter(([,low,high])=>high===null).map(([,low])=>low);
  assert.deepEqual(channels,[5332,5348,5373,5405]);
  for (const khz of channels){
    assert.doesNotMatch(at(khz).services,/amateur/i);
    assert.match(at(khz).services,/C21/);
    assert.equal(amateurGuide(khz).bandwidth,'2.8 kHz');
    assert.match(amateurGuide(khz).condition,/C21/);
  }
  assert.equal(amateurGuide(5333),null);
  assert.equal(amateurGuide(5351.5).item,7);
  assert.equal(amateurGuide(5366.5),null);
  assert.match(amateurGuide(81000000).condition,/5\.561A/);
  assert.match(amateurGuide(81000000).tip,/older microwave/);
  assert.equal(amateurGuide(81500000),null);
  assert.equal(amateurGuide(220000).item,20);
  assert.match(amateurGuide(221999).condition,/exceptional disaster relief/);
  assert.equal(amateurGuide(222000).item,21);
});

test('the calling example is one point in two allocations with one qualification row',()=>{
  for (const [value,unit] of [['146.520','MHz'],['146520','kHz'],['0.146520','GHz']]){
    const g=amateurGuide(frequencyKHz(value,unit));
    assert.equal(g.item,18);
    assert.equal(g.qualifications,'Basic');
    assert.equal(g.bandwidth,'30 kHz');
    assert.equal(g.title,'2 m national FM calling');
    assert.match(g.tip,/another clear FM simplex channel/);
    assert.match(g.planURL,/144-mhz-2m-page/);
  }
  assert.match(at(145800).services,/AMATEUR-SATELLITE/);
  assert.equal(at(146520).services,'AMATEUR');
  assert.equal(amateurGuide(145800).item,amateurGuide(146520).item);
  assert.match(amateurGuide(146430).tip,/repeater input/);
  assert.equal(amateurGuide(146535).title,'2 m FM simplex');
  for (const other of [146519.999,146520.001,146521,146535])
    assert.doesNotMatch(amateurGuide(other).title,/calling/);
});

test('examples resolve to RAC plans and named searches leave ISED allocations intact',()=>{
  for (const [khz,[title]] of examples){
    const g=amateurGuide(khz);
    assert.equal(g.title,title);
    assert.equal(new URL(g.planURL).hostname,'www.rac.ca');
  }
  assert.match(amateurGuide(14100).qualifications,/Honours/);
  assert.match(amateurGuide(446000).condition,/interference/);
  for (const term of ['Amateur','ham radio','RAC','2 m','APRS','70 cm']){
    const example=radioRange(term).example;
    assert.ok(matching(bands,term).includes(locate(bands,example,'kHz')));
    assert.ok(examples.has(example));
  }
  assert.deepEqual(matching(bands,'2m').map(i=>bands[i].low),[144000,146000]);
});


test('the 20 m article experiment keeps the two allocations separate from one Schedule I item',()=>{
  for(const text of ['20 m','20m','20-metre band','20 METRES','20 meter band']){
    assert.equal(radioRange(text).example,14200);
    assert.deepEqual(matching(bands,text).map(i=>bands[i].low),[14000,14250]);
  }
  for(const [value,unit] of [['14200','kHz'],['14.200','MHz'],['0.0142','GHz']]){
    const khz=frequencyKHz(value,unit);
    assert.equal(khz,14200);
    const state=receiverReadout(at(khz),khz);
    assert.equal(state.wavelength,'λ ≈ 21.11 m');
    assert.equal(state.position,80);
  }
  for (const khz of [14200,14249.999,14250,14300,14349.999]){
    const g=amateurGuide(khz);
    assert.equal(g.item,12);
    assert.equal(g.bandwidth,'6 kHz');
    assert.match(g.qualifications,/Honours.+Morse.+Advanced/);
    assert.match(g.tip,/upper sideband/);
    assert.match(g.planURL,/rac-0-30-mhz-band-plan/);
    assert.equal(at(khz).services.includes('AMATEUR-SATELLITE'),khz<14250);
  }
  assert.deepEqual(twentyMetres(bands),{low:14000,high:14350,split:14250,splitPercent:25000/350});
  const pair=[at(14200),at(14300)];
  assert.equal(twentyMetres([]),null);
  assert.equal(twentyMetres([pair[0]]),null);
  assert.equal(twentyMetres([{...pair[0],services:'AMATEUR'},pair[1]]),null);
  assert.equal(twentyMetres([pair[0],{...pair[1],low:14251}]),null);
});

test('RAC 20 m mode boundaries include only one exact beacon example',()=>{
  const edges=[
    [14000,/Morse/],[14070,/Digital$/],[14073,/Digital and CW/],
    [14100.5,/Digital$/],[14112,/Phone/],[14230,/Slow-scan TV/],[14236,/Phone/]
  ];
  for(const [i,[khz,title]] of edges.entries()){
    assert.match(amateurGuide(khz).title,title);
    if(i) assert.match(amateurGuide(khz-.001).title,edges[i-1][1]);
  }
  assert.match(amateurGuide(14100).title,/beacons/);
  for(const other of [14099.999,14100.001]) assert.match(amateurGuide(other).title,/Digital and CW/);
  assert.equal(amateurGuide(13999.999),null);
  assert.equal(amateurGuide(14350),null);
});

test('RAC 6 m beacon segment and 2 m satellite guard bands use their own limits',()=>{
  for(const khz of [50050,50070,50099.999]) assert.match(amateurGuide(khz).title,/CW and beacons/);
  assert.doesNotMatch(amateurGuide(50100).title,/beacons/);
  assert.match(amateurGuide(145790).tip,/Note 9/);
  for(const khz of [145790.001,145799.999,146000,146009.999])
    assert.match(amateurGuide(khz).title,/guard band/);
  for(const khz of [145800,145999.999,146010]) assert.doesNotMatch(amateurGuide(khz).title,/guard band/);
});
