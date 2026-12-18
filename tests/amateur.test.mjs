import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {amateurGuide,examples,schedule} from '../web/amateur.mjs';
import {frequencyKHz,locate,matching,radioRange} from '../web/model.mjs';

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
