import test from "node:test";
import assert from "node:assert/strict";
import { direction, results } from "../web/tv-transmitters/model.mjs";
test("true bearings wrap north and disappear at the transmitter", () => {
  assert.equal(direction(0, 0, 1, 0).bearing, 0);
  assert.equal(direction(0, 0, 0, -1).bearing, 270);
  assert.equal(direction(44, -63, 44, -63).bearing, null);
  assert.ok(Math.abs(direction(0, 0, 0, 1).km - 111.195) < 0.01);
});
test("radius and mode use the visitor point", () => {
  const rows = [
    ["A", "NS", "Example", 8, "Digital", 44, -63],
    ["B", "BC", "Other", 9, "Analog", 49, -123],
  ];
  assert.equal(results(rows, 44, -63, 50, "All").length, 1);
  assert.equal(results(rows, 44, -63, 50, "Analog").length, 0);
});
