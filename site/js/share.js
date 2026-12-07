// "Heute teilen": zeichnet Foto + Countdown in ein 4:5-Bild und übergibt es ans Teilen-Menü
// des Handys (→ WhatsApp). Wo Datei-Teilen fehlt (Desktop), wird das Bild heruntergeladen.

const W = 1080;
const H = 1350;
const SEA = "#12466b";
const SAND = "#f2c6c2";
const LIME = "#fbfaf7";

function drawCover(ctx, img, w, h) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** Erzeugt das Tagesbild als JPEG-Blob. */
export async function renderShareImage(img, days, text) {
  await Promise.all([
    document.fonts.load('400 200px "Young Serif"'),
    document.fonts.load('400 40px "Figtree"'),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, W, H);
  drawCover(ctx, img, W, H);

  // Meer-Verlauf von unten, damit der Text auf jedem Foto lesbar ist
  const grad = ctx.createLinearGradient(0, H * 0.45, 0, H);
  grad.addColorStop(0, "rgba(18, 70, 107, 0)");
  grad.addColorStop(0.55, "rgba(18, 70, 107, 0.85)");
  grad.addColorStop(1, "rgba(18, 70, 107, 1)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const x = 72;
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(12, 51, 80, 0.4)";
  ctx.shadowBlur = 24;

  if (days > 1) {
    ctx.fillStyle = SAND;
    ctx.font = '400 300px "Young Serif", Georgia, serif';
    ctx.fillText(String(days), x - 8, H - 250);
    ctx.fillStyle = LIME;
    ctx.font = '400 78px "Young Serif", Georgia, serif';
    ctx.fillText("Tage bis Kreta", x, H - 150);
  } else {
    ctx.fillStyle = SAND;
    ctx.font = '400 84px "Young Serif", Georgia, serif';
    ctx.fillText(text, x, H - 150, W - 2 * x);
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(251, 250, 247, 0.8)";
  ctx.font = '400 40px "Figtree", system-ui, sans-serif';
  ctx.fillText("Abflug am 18. Mai 2027", x, H - 80);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Bild konnte nicht erzeugt werden"))), "image/jpeg", 0.85),
  );
}

/**
 * Teilt die Datei über das Handy-Menü; ohne Datei-Teilen wird sie heruntergeladen.
 * Wichtig: navigator.share() wird ohne vorheriges await aufgerufen. Safari erlaubt Teilen
 * nur unmittelbar nach dem Antippen, deshalb muss die Datei schon fertig vorliegen.
 */
export async function shareOrDownload(file, text) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch (err) {
      if (err.name === "AbortError") return "cancelled"; // Abbrechen im Menü ist kein Fehler
      if (err.name !== "NotAllowedError") throw err;
      // NotAllowedError: Browser verweigert Teilen → Bild stattdessen speichern
    }
  }
  download(file);
  return "downloaded";
}

function download(file) {
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function setupShare({ img, days, text, date, button, hint }) {
  const idleLabel = button.textContent;
  let file = null;

  // Bild sofort vorbereiten, damit der Klick direkt teilen kann.
  button.textContent = "Bild wird vorbereitet …";
  renderShareImage(img, days, text)
    .then((blob) => {
      file = new File([blob], `kreta-countdown-${date}.jpg`, { type: "image/jpeg" });
      button.textContent = idleLabel;
      button.disabled = false;
    })
    .catch((err) => {
      console.error(err);
      button.hidden = true;
      hint.textContent = "Das Teilen-Bild konnte nicht erstellt werden. Bitte lade die Seite neu.";
    });

  button.addEventListener("click", async () => {
    if (!file) return;
    try {
      const result = await shareOrDownload(file, `${text} 🌊`);
      if (result === "downloaded") hint.textContent = "Bild gespeichert. Du kannst es jetzt in WhatsApp senden.";
    } catch (err) {
      console.error(err);
      hint.textContent = "Teilen hat nicht geklappt. Bitte versuche es noch einmal.";
    }
  });
}
