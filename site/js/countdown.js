// Countdown in ganzen Kalendertagen nach deutscher Zeit – unabhängig von der Zeitzone des Geräts.

export const TARGET_DATE = "2027-05-18";

const berlinFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Kalenderdatum in Berlin als "YYYY-MM-DD". */
export function berlinDateString(now) {
  // formatToParts statt format: unabhängig davon, wie ein Browser "en-CA" darstellt.
  const p = Object.fromEntries(berlinFormat.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Tage von fromYmd bis toYmd. Über UTC-Mitternacht gerechnet, daher ohne Sommerzeit-Effekte. */
export function daysBetween(fromYmd, toYmd) {
  return Math.round((Date.parse(toYmd + "T00:00:00Z") - Date.parse(fromYmd + "T00:00:00Z")) / 86_400_000);
}

export function daysUntilTrip(now) {
  return daysBetween(berlinDateString(now), TARGET_DATE);
}

export function countdownText(days) {
  if (days > 1) return `Noch ${days} Tage bis Kreta`;
  if (days === 1) return "Morgen geht's nach Kreta!";
  if (days === 0) return "Heute geht's nach Kreta!";
  return "Wir sind auf Kreta 🌞";
}
