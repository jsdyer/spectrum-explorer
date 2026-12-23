import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {count, studyPlan, toCsv} from '../web/amateur-study/plan.mjs';

const bank = JSON.parse(readFileSync(new URL('../web/amateur-study/bank.json', import.meta.url)));

test('ISED section totals and daily ranges cover every ID exactly once', () => {
  for (const [level, counts] of [
    ['basic', [199,99,199,63,142,140,87,55]],
    ['advanced', [54,132,66,44,99,55,99]]
  ]) {
    assert.deepEqual(bank[level].map(count), counts);
    for (const pace of [5, 20, 100]) {
      const plan = studyPlan(bank[level], pace);
      const ids = new Set();
      for (const ranges of plan) {
        const size = ranges.reduce((n, row) => n + row.count, 0);
        assert.ok(size <= pace && (ranges === plan.at(-1) || size === pace));
        for (const {first, last, count: n} of ranges) {
          assert.equal(first.slice(0, -3), last.slice(0, -3));
          assert.equal(Number(last.slice(-3)) - Number(first.slice(-3)) + 1, n);
          for (let i = 0; i < n; i++) ids.add(first.slice(0, -3) + (Number(first.slice(-3)) + i));
        }
      }
      assert.equal(ids.size, counts.reduce((n, v) => n + v));
    }
  }
});

test('focus, CSV quoting, leading zeros and no selections', () => {
  assert.deepEqual(studyPlan([], 20), []);
  assert.throws(() => studyPlan(bank.basic, 0));
  const plan = studyPlan([bank.basic[2]], 20);
  assert.equal(plan.length, 10);
  assert.ok(toCsv(plan, bank.checked).startsWith('day,section_name,first_question,last_question,questions,bank_checked\r\n1,"Station Assembly, Practice and Safety",B-003-001-001,'));
});
