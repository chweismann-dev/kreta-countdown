import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { processImage, prepareAll } from "../tools/prepare.mjs";
import { generateKey, importKey, decryptBytes } from "../site/js/crypto.js";

// Rauschbild, damit JPEG nicht trivial klein komprimiert (realistischer für den Größentest)
function noise(w, h) {
  const buf = Buffer.alloc(w * h * 3);
  for (let i = 0; i < buf.length; i++) buf[i] = (i * 2654435761) >>> 24;
  return sharp(buf, { raw: { width: w, height: h, channels: 3 } });
}

async function fixture(dir, name, w, h, metadata) {
  const p = join(dir, name);
  let img = noise(w, h).jpeg({ quality: 95 });
  if (metadata) img = img.withMetadata(metadata);
  await writeFile(p, await img.toBuffer());
  return p;
}

test("strips metadata and shrinks", async () => {
  const dir = await mkdtemp(join(tmpdir(), "kreta-"));
  const src = await fixture(dir, "big.jpg", 4000, 3000, {
    exif: { IFD0: { Make: "Testkamera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "35/1 20/1 0/1" } },
  });
  assert.ok((await sharp(src).metadata()).exif, "Fixture braucht EXIF");
  const out = await processImage(src);
  const meta = await sharp(out).metadata();
  assert.ok(Math.max(meta.width, meta.height) <= 1600);
  assert.ok(out.length < 300 * 1024, `zu groß: ${out.length}`);
  assert.equal(meta.exif, undefined);
});

test("applies EXIF orientation", async () => {
  const dir = await mkdtemp(join(tmpdir(), "kreta-"));
  const src = await fixture(dir, "rot.jpg", 400, 200, { orientation: 6 });
  const meta = await sharp(await processImage(src)).metadata();
  assert.equal(meta.width, 200);
  assert.equal(meta.height, 400);
});

test("prepareAll roundtrip", async () => {
  const src = await mkdtemp(join(tmpdir(), "kreta-src-"));
  const out = await mkdtemp(join(tmpdir(), "kreta-out-"));
  await fixture(src, "b.jpg", 300, 200);
  await fixture(src, "a.jpg", 300, 200);
  await writeFile(join(src, "notiz.txt"), "kein Bild");
  await writeFile(join(out, "99.bin"), "alt");
  const keyStr = await generateKey();

  const { count } = await prepareAll({ srcDir: src, outDir: out, key: await importKey(keyStr) });

  assert.equal(count, 2);
  const manifest = JSON.parse(await readFile(join(out, "manifest.json"), "utf8"));
  assert.deepEqual(manifest, { count: 2, files: ["00.bin", "01.bin"] });
  assert.deepEqual((await readdir(out)).sort(), ["00.bin", "01.bin", "manifest.json"]);
  const plain = await decryptBytes(await importKey(keyStr), new Uint8Array(await readFile(join(out, "00.bin"))));
  assert.equal(plain[0], 0xff);
  assert.equal(plain[1], 0xd8);
});
