import { importKey, decryptBytes } from "./crypto.js";
import { berlinDateString, daysUntilTrip, countdownText } from "./countdown.js";
import { photoIndexForDate } from "./photoOfDay.js";
import { setupShare } from "./share.js";
import { photoErrorMessage } from "./errors.js";

const $ = (id) => document.getElementById(id);

function renderCount(days) {
  const count = $("count");
  count.setAttribute("aria-label", countdownText(days));
  if (days > 1) {
    $("count-number").textContent = String(days);
    $("count-label").textContent = "Tage bis Kreta";
  } else {
    $("count-number").textContent = "";
    $("count-label").textContent = countdownText(days);
    count.classList.add("is-sentence");
  }
}

function keyFromHash() {
  return new URLSearchParams(location.hash.slice(1)).get("k");
}

async function loadPhoto(today) {
  const key = await importKey(keyFromHash());
  const res = await fetch("photos/manifest.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`Manifest: HTTP ${res.status}`);
  const { count, files } = await res.json();
  const file = files[photoIndexForDate(today, count)];
  const bin = await fetch(`photos/${file}`);
  if (!bin.ok) throw new Error(`Foto: HTTP ${bin.status}`);
  const jpeg = await decryptBytes(key, new Uint8Array(await bin.arrayBuffer()));
  return URL.createObjectURL(new Blob([jpeg], { type: "image/jpeg" }));
}

async function main() {
  const now = new Date();
  const days = daysUntilTrip(now);
  renderCount(days);

  const img = $("photo-img");
  try {
    img.src = await loadPhoto(berlinDateString(now));
    await img.decode();
    img.hidden = false;
    requestAnimationFrame(() => img.classList.add("is-loaded"));
    setupShare({ img, days, text: countdownText(days), date: berlinDateString(now), button: $("share"), hint: $("share-hint") });
  } catch (err) {
    console.info("Foto nicht verfügbar:", err.name, err.message);
    $("photo-note").textContent = photoErrorMessage(err);
    $("photo-note").hidden = false;
    $("share").hidden = true;
    $("share-hint").hidden = true;
  }
}

// Wer die Seite über Nacht offen lässt, bekommt beim Zurückkehren den neuen Tag.
let shownDate = berlinDateString(new Date());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && berlinDateString(new Date()) !== shownDate) {
    location.reload();
  }
});
window.addEventListener("hashchange", () => location.reload());

main();
