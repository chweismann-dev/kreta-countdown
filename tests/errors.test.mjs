import { test } from "node:test";
import assert from "node:assert/strict";
import { photoErrorMessage, LINK_MESSAGE, LOAD_MESSAGE } from "../site/js/errors.js";
import { generateKey, importKey, encryptBytes, decryptBytes } from "../site/js/crypto.js";

const catchErr = (p) => p.then(() => assert.fail("hätte werfen müssen"), (e) => e);

test("fehlender oder kaputter Schlüssel → Link-Hinweis", async () => {
  assert.equal(photoErrorMessage(await catchErr(importKey(null))), LINK_MESSAGE);
  assert.equal(photoErrorMessage(await catchErr(importKey("abc"))), LINK_MESSAGE);
});

test("falscher Schlüssel → Link-Hinweis", async () => {
  const enc = await encryptBytes(await importKey(await generateKey()), new Uint8Array([1, 2, 3]));
  const err = await catchErr(decryptBytes(await importKey(await generateKey()), enc));
  assert.equal(photoErrorMessage(err), LINK_MESSAGE);
});

test("Netzwerk- oder Serverfehler → Lade-Hinweis", () => {
  assert.equal(photoErrorMessage(new TypeError("Failed to fetch")), LOAD_MESSAGE);
  assert.equal(photoErrorMessage(new Error("Foto: HTTP 503")), LOAD_MESSAGE);
});

test("Texte", () => {
  assert.equal(LINK_MESSAGE, "Bitte öffne den Link aus der Familiengruppe.");
  assert.equal(LOAD_MESSAGE, "Das Foto konnte gerade nicht geladen werden. Bitte lade die Seite später neu.");
});
