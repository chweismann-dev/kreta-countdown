// AES-GCM-Verschlüsselung der Fotos. Läuft identisch im Browser und in Node (globalThis.crypto).
// Dateiformat: 12 Byte IV, direkt gefolgt vom Ciphertext (inkl. 16-Byte-Auth-Tag).

const subtle = globalThis.crypto.subtle;
const IV_LENGTH = 12;

function toBase64Url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Neuer 256-Bit-Schlüssel als base64url-String (43 Zeichen). */
export async function generateKey() {
  return toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(32)));
}

/** base64url-Schlüssel → CryptoKey. Wirft bei falschem Format oder falscher Länge. */
export async function importKey(b64url) {
  if (typeof b64url !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(b64url)) {
    throw Object.assign(new Error("Ungültiger Schlüssel"), { name: "KeyError" });
  }
  return subtle.importKey("raw", fromBase64Url(b64url), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptBytes(key, bytes) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const cipher = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv }, key, bytes));
  const out = new Uint8Array(IV_LENGTH + cipher.length);
  out.set(iv);
  out.set(cipher, IV_LENGTH);
  return out;
}

/** Wirft (OperationError), wenn Schlüssel falsch oder Daten manipuliert sind. */
export async function decryptBytes(key, data) {
  const iv = data.subarray(0, IV_LENGTH);
  const cipher = data.subarray(IV_LENGTH);
  return new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv }, key, cipher));
}
