import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {morse,selectRows} from '../web/amateur-call-signs/radio.mjs';

const {rows}=JSON.parse(readFileSync(new URL('../web/amateur-call-signs/records.json',import.meta.url)));

test('VE7SAR practice signal has 18 marks and no trailing letter or word gap',()=>{
  const marks=[[0,1],[2,1],[4,1],[6,3], [12,1], [16,3],[20,3],[24,1],[26,1],[28,1],
               [32,1],[34,1],[36,1], [40,1],[42,3], [48,1],[50,3],[54,1]];
  for(const speed of [6,12,18]){
    const plan=morse('VE7SAR',speed);
    const units=t=>Math.round(t*speed/1.2);
    assert.deepEqual(plan.tones.map(t=>[units(t.at),units(t.duration)]),marks);
    assert.deepEqual(plan.letters.map(l=>units(l.start)),[0,12,16,32,40,48]);
    assert.equal(units(plan.duration),55);
    assert.ok(Math.abs(plan.unit-1.2/speed)<1e-10);
  }
});

test('every published club call and event prefix has a consistent keying strip',()=>{
  for(const [call] of rows){
    const plan=morse(call);
    assert.ok(plan,call);
    let cursor=0, i=0;
    for(const {letter,marks,start} of plan.letters){
      assert.equal(Math.round(start*1000),cursor,call);
      for(const mark of marks){
        const tone=plan.tones[i++];
        const ms=mark==='.'?100:300;
        assert.equal(Math.round(tone.at*1000),cursor,call);
        assert.equal(Math.round(tone.duration*1000),ms,call);
        cursor+=ms+100;
      }
      assert.equal(Math.round(morse(letter).duration*1000),cursor-100-Math.round(start*1000),call);
      cursor+=200;
    }
    assert.equal(i,plan.tones.length,call);
    assert.equal(Math.round(plan.duration*1000),cursor-300,call);
  }
});

test('a shared event date distinguishes multiple uses of a prefix and excludes conflicting dates',()=>{
  const event=(start,end)=>['EX1','Special event','Festival','','',start,end];
  const first=event('2018-01-01','2018-02-01'),last=event('2026-01-01','2026-02-01');
  const bad=event('2026-01-02','2025-12-12');
  for(const record of [first,last]){
    assert.deepEqual(selectRows([first,bad,last],record[0],record[1],record[5]),[record]);
  }
});
