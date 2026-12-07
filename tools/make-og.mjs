// Erzeugt site/og.png: neutrale Linkvorschau für WhatsApp (1200×630), bewusst OHNE private Fotos.
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const font = (await readFile(root + "site/fonts/young-serif-latin-400-normal.woff2")).toString("base64");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <style>@font-face{font-family:YS;src:url(data:font/woff2;base64,${font})}</style>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9cc3d6"/><stop offset="1" stop-color="#c9dde6"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f6f93"/><stop offset="1" stop-color="#12466b"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <circle cx="960" cy="170" r="78" fill="#f6d9a8"/>
  <path d="M0 330 C 160 290 300 300 420 320 C 560 270 700 250 860 300 C 980 280 1100 300 1200 290 L1200 360 L0 360 Z" fill="#8a9a5b" opacity="0.55"/>
  <rect y="350" width="1200" height="280" fill="url(#sea)"/>
  <text x="72" y="500" font-family="YS, Georgia, serif" font-size="96" fill="#f2c6c2">Countdown bis Kreta</text>
  <text x="76" y="570" font-family="YS, Georgia, serif" font-size="40" fill="#fbfaf7">Jeden Tag ein neues Urlaubsfoto</text>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(root + "site/og.png");
console.log("site/og.png erzeugt");
