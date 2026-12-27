import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {local,downloadRows,color} from '../web/3500-mhz-auction/model.mjs';
const data=JSON.parse(readFileSync(new URL('../web/3500-mhz-auction/results.json',import.meta.url)));
const area=(id,key)=>local(data.areas[id],key,data.groups);
test('Toronto separates new licences, transitioned holdings and assignment price',()=>{
 assert.deepEqual(area('4-077','RO'),{clock:777408000,extra:26924,shared:false,won:4,old:3,total:777434924});
 assert.equal(area('4-077','').clock,2089828000);
});
test('positive grouped charges are never allocated to one area',()=>{
 assert.equal(area('4-015','RO').total,null);
 assert.equal(area('4-015','').total,null);
 assert.equal(area('4-170','RO').total,0);
 assert.equal(area('4-171','RO'),null);
 assert.notEqual(color(null),color(0));
});
test('sum CSV base rows and count each assignment group once',()=>{
 const rows=downloadRows(data,'').slice(1);
 const groups=new Map(rows.map(r=>[r[6],r[7]]));
 assert.equal(groups.size,574);
 assert.equal(rows.reduce((n,r)=>n+r[5],0),8831029798);
 assert.equal([...groups.values()].reduce((a,b)=>a+b),80533745);
 assert.equal(downloadRows(data,'RO').length,170);
});

import {verdict} from '../web/3500-mhz-auction/compare.mjs'
test('national prices and new blocks can have opposite winners or ties', () => {
  const a = {name:'Bell', price:2074088697, won:271}
  const b = {name:'Vidéotron', price:829966483, won:294}
  assert.equal(verdict(a,b,'price'), 'Bell paid $1.24 billion more')
  assert.equal(verdict(b,a,'won'), 'Vidéotron won 23 more new blocks')
  assert.equal(verdict(a,{...b, won:270},'won'), 'Bell won 1 more new block')
  assert.equal(verdict(a,{...b, price:a.price},'price'), 'Both paid the same price')
  assert.equal(verdict({won:0},{won:0},'won'), 'Neither won new blocks')
})
