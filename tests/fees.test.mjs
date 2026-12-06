import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate} from '../web/annual-spectrum-fees/model.mjs';
test('only the excess enters a higher tier and the local licence uses the group blend',()=>{
  assert.equal(estimate(2026,20,500000,0).fee,5000);
  assert.equal(estimate(2026,20,500000,890).fee,5000);
  const two=estimate(2026,20,500000,1790);
  assert.deepEqual(two.charges,[450000,9900000,0]);
  assert.equal(two.fee,57500);
  const three=estimate(2026,20,500000,2690);
  assert.equal(three.rate,.01116667);
  assert.equal(three.fee,111666.7);
  assert.equal(three.alone,5000);
  assert.equal(estimate(2026,60,30000000,0).alone,10350000);
});
test('annual adjustments and per-licence floors',()=>{
  assert.equal(estimate(2026,5,1000,0).fee,250);
  assert.equal(estimate(2027,5,1000,0).fee,257);
  assert.equal(estimate(2027,20,500000,1790).fee,59110);
});
test('reject invalid holdings and unknown schedules',()=>{
  assert.throws(()=>estimate(2028,5,1000,0));
  assert.throws(()=>estimate(2026,5,1000,-1));
});
