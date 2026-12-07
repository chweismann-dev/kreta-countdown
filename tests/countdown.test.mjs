import { test } from "node:test";
import assert from "node:assert/strict";
import { TARGET_DATE, berlinDateString, daysBetween, daysUntilTrip, countdownText } from "../site/js/countdown.js";

test("Zieldatum ist der 18.05.2027", () => {
  assert.equal(TARGET_DATE, "2027-05-18");
});

test("heute (07.12.2026) sind es 162 Tage", () => {
  assert.equal(daysUntilTrip(new Date("2026-12-07T10:00:00Z")), 162);
});

test("uses Berlin date across UTC midnight", () => {
  // 22:30 UTC = 00:30 Sommerzeit Berlin am 18.05.
  assert.equal(berlinDateString(new Date("2027-05-17T22:30:00Z")), "2027-05-18");
  assert.equal(daysUntilTrip(new Date("2027-05-17T22:30:00Z")), 0);
  // Winter: 23:30 UTC = 00:30 MEZ am Folgetag
  assert.equal(berlinDateString(new Date("2026-12-07T23:30:00Z")), "2026-12-08");
});

test("across DST switch", () => {
  assert.equal(daysBetween("2027-03-27", "2027-03-29"), 2);
  assert.equal(daysBetween("2026-10-24", "2026-10-26"), 2);
});

test("countdownText", () => {
  assert.equal(countdownText(162), "Noch 162 Tage bis Kreta");
  assert.equal(countdownText(2), "Noch 2 Tage bis Kreta");
  assert.equal(countdownText(1), "Morgen geht's nach Kreta!");
  assert.equal(countdownText(0), "Heute geht's nach Kreta!");
  assert.equal(countdownText(-3), "Wir sind auf Kreta 🌞");
});
