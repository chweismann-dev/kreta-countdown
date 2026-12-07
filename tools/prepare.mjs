// Bereitet die privaten Fotos für die Veröffentlichung vor:
// drehen (EXIF) → verkleinern → Metadaten entfernen → AES-GCM-verschlüsseln → site/photos/
//
// Aufruf: npm run prepare-photos [-- --new-key]

import { readdir, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { generateKey, importKey, encryptBytes } from "../site/js/crypto.js";

const MAX_EDGE = 1600;
const MAX_BYTES = 300 * 1024;
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".heic", ".webp"]);
export const SITE_URL = "https://chweismann-dev.github.io/kreta-countdown/";

/** Liefert ein verkleinertes JPEG ohne Metadaten (sharp entfernt sie, solange withMetadata fehlt). */
export async function processImage(inputPath) {
  for (let quality = 78; ; quality -= 8) {
    const out = await sharp(inputPath)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    if (out.length < MAX_BYTES || quality <= 30) return out;
  }
}

export async function prepareAll({ srcDir, outDir, key }) {
  const sources = (await readdir(srcDir))
    .filter((f) => IMAGE_EXT.has(extname(f).toLowerCase()))
    .sort();
  await mkdir(outDir, { recursive: true });
  for (const f of await readdir(outDir)) {
    if (f.endsWith(".bin")) await rm(join(outDir, f));
  }
  const files = [];
  for (const [i, name] of sources.entries()) {
    const file = String(i).padStart(2, "0") + ".bin";
    const jpeg = await processImage(join(srcDir, name));
    await writeFile(join(outDir, file), await encryptBytes(key, jpeg));
    files.push(file);
  }
  await writeFile(join(outDir, "manifest.json"), JSON.stringify({ count: files.length, files }) + "\n");
  return { count: files.length };
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const keyFile = join(root, "secret.key");
  let keyStr;
  if (process.argv.includes("--new-key") || !existsSync(keyFile)) {
    keyStr = await generateKey();
    await writeFile(keyFile, keyStr + "\n");
    console.log("Neuer Schlüssel erzeugt (secret.key).");
  } else {
    keyStr = (await readFile(keyFile, "utf8")).trim();
  }
  const { count } = await prepareAll({
    srcDir: join(root, "Bilder"),
    outDir: join(root, "site", "photos"),
    key: await importKey(keyStr),
  });
  console.log(`${count} Fotos verschlüsselt nach site/photos/`);
  console.log(`Familien-Link: ${SITE_URL}#k=${keyStr}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
