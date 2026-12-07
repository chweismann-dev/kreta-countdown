import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKey, importKey, encryptBytes, decryptBytes } from "../site/js/crypto.js";

const bytes = new TextEncoder().encode("Kreta-Foto 🌊");

test("roundtrip", async () => {
  const k = await importKey(await generateKey());
  const out = await decryptBytes(k, await encryptBytes(k, bytes));
  assert.deepEqual(out, bytes);
});

test("generateKey liefert 43 base64url-Zeichen", async () => {
  assert.match(await generateKey(), /^[A-Za-z0-9_-]{43}$/);
});

test("fresh iv", async () => {
  const k = await importKey(await generateKey());
  const a = await encryptBytes(k, bytes);
  const b = await encryptBytes(k, bytes);
  assert.notDeepEqual(a, b);
});

test("decrypt rejects wrong key", async () => {
  const k1 = await importKey(await generateKey());
  const k2 = await importKey(await generateKey());
  const enc = await encryptBytes(k1, bytes);
  await assert.rejects(decryptBytes(k2, enc));
});

test("importKey rejects garbage", async () => {
  await assert.rejects(importKey("abc"));
  await assert.rejects(importKey(""));
});
