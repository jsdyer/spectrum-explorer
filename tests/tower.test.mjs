import test from 'node:test';
import assert from 'node:assert/strict';
import {notice,fees} from '../web/cell-tower-rules/model.mjs';
test('include the boundary, trigger newspaper notice at 30 m',()=>{
 assert.deepEqual(notice(29),{radius:87,paper:false,inside:[true,false,false]});
 assert.deepEqual(notice(30),{radius:90,paper:true,inside:[true,true,false]});
 assert.deepEqual(notice(50).inside,[true,true,true]);
 assert.deepEqual(notice(10).inside,[false,false,false]);
 assert.throws(()=>notice(61));
});
test('same ten applications across the two city categories',()=>{
 assert.deepEqual(fees(5),{fresh:5,total:16105,difference:14925});
 assert.equal(fees(0).total,31030);
 assert.equal(fees(10).total,1180);
 assert.throws(()=>fees(.5));
});
