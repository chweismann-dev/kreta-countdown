import { test } from "node:test";
import assert from "node:assert/strict";

test("berlinDateString hängt nicht vom Locale-Format ab", async () => {
  // Simuliert einen Browser, dessen en-CA-Format "12/7/2026" liefert (ICU-Regression).
  const proto = Intl.DateTimeFormat.prototype;
  const orig = Object.getOwnPropertyDescriptor(proto, "format");
  Object.defineProperty(proto, "format", { configurable: true, get: () => () => "12/7/2026" });
  try {
    const { berlinDateString } = await import("../site/js/countdown.js?fmt");
    assert.equal(berlinDateString(new Date("2026-12-07T10:00:00Z")), "2026-12-07");
  } finally {
    Object.defineProperty(proto, "format", orig);
  }
});
