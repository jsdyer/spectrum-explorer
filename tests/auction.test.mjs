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
