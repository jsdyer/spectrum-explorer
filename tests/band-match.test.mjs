import { test } from "node:test";
import assert from "node:assert/strict";
import { matchingBands } from "../web/band-match.mjs";

const bands = [
  {low: 4063, high: 4100, label: "4.063 - 4.1 MHz", services: "MARITIME MOBILE", count: 2},
  {low: 4000, high: 4063, label: "4 - 4.063 MHz", services: "FIXED", count: 1},
  {low: 146000, high: 148000, label: "146 - 148 MHz", services: "AMATEUR", count: 0},
];

test("Finds exact lower edges in ranked rows in every unit; upper edge excluded", () => {
  for (const q of ["4063000 Hz","4063 kHz","4.063 MHz"," .004063GHz ","4.063"]) {
    assert.deepEqual(matchingBands(bands, q), [0]);
  }
  assert.deepEqual(matchingBands(bands,"4.062999"),[1]);
  assert.deepEqual(matchingBands(bands,"4.1"),[]);
});

test("Service text, aliases and the records filter work together", () => {
  assert.deepEqual(matchingBands(bands, "maritime"), [0]);
  assert.deepEqual(matchingBands(bands, "ham"), [2]);
  assert.deepEqual(matchingBands(bands, "146.52", true), []);
  assert.deepEqual(matchingBands(bands, "Amateur", true), []);
  assert.deepEqual(matchingBands(bands, "", true), [0,1]);
  assert.deepEqual(matchingBands(bands, ""), [0,1,2]);
});
