import { test } from "node:test";
import assert from "node:assert/strict";
import { EPOCH, shuffledRound, photoIndexForDate } from "../site/js/photoOfDay.js";

const COUNT = 24;

function addDays(ymd, n) {
  const d = new Date(ymd + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

test("deterministic", () => {
  assert.equal(photoIndexForDate("2027-01-15", COUNT), photoIndexForDate("2027-01-15", COUNT));
  assert.deepEqual(shuffledRound(COUNT, 3), shuffledRound(COUNT, 3));
});

test("each photo once per round", () => {
  const seen = new Set();
  for (let i = 0; i < COUNT; i++) seen.add(photoIndexForDate(addDays(EPOCH, i), COUNT));
  assert.equal(seen.size, COUNT);
});

test("shuffledRound ist eine Permutation", () => {
  for (const r of [-2, 0, 1, 7]) {
    const p = shuffledRound(COUNT, r);
    assert.deepEqual([...p].sort((a, b) => a - b), [...Array(COUNT).keys()]);
  }
});

test("no repeat at round boundary", () => {
  for (let r = -3; r <= 10; r++) {
    const last = shuffledRound(COUNT, r).at(-1);
    const first = shuffledRound(COUNT, r + 1)[0];
    assert.notEqual(first, last, `Runde ${r} → ${r + 1}`);
  }
});

test("kein Foto zweimal hintereinander über 200 Tage", () => {
  let prev = -1;
  for (let i = 0; i < 200; i++) {
    const idx = photoIndexForDate(addDays(EPOCH, i), COUNT);
    assert.notEqual(idx, prev, `Tag ${i}`);
    prev = idx;
  }
});

test("valid for negative and far-future days", () => {
  for (const ymd of ["2026-01-01", "2030-01-01"]) {
    const idx = photoIndexForDate(ymd, COUNT);
    assert.ok(Number.isInteger(idx) && idx >= 0 && idx < COUNT, `${ymd} → ${idx}`);
  }
});

test("not identity order", () => {
  assert.notDeepEqual(shuffledRound(COUNT, 0), [...Array(COUNT).keys()]);
});
