// Foto des Tages: zufällig wirkende, aber für alle Familienmitglieder gleiche Auswahl.
// Idee: Die Tage werden in Runden zu je `count` Tagen eingeteilt. Jede Runde ist eine gemischte
// Reihenfolge aller Fotos, so kommt jedes Foto einmal dran, bevor sich eines wiederholt.

import { daysBetween } from "./countdown.js";

export const EPOCH = "2026-12-07"; // Tag 0
export const SEED = 20270518;

/**
 * Deterministischer Zufallsgenerator (mulberry32): gleicher Seed → gleiche Zahlenfolge.
 * Liefert eine Funktion, die bei jedem Aufruf eine Zahl in [0, 1) zurückgibt.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Gemischte Reihenfolge der Foto-Indizes 0..count-1 für Runde `round`.
 *
 * Anforderungen (siehe tests/photoOfDay.test.mjs):
 *  - gleiche Eingabe → gleiche Reihenfolge (Zufall nur über mulberry32(SEED + round))
 *  - jede Zahl 0..count-1 genau einmal
 *  - das erste Foto einer Runde darf nicht gleich dem letzten Foto der Vorrunde sein
 *
 * @param {number} count  Anzahl Fotos
 * @param {number} round  Rundennummer (kann negativ sein)
 * @returns {number[]}
 */
export function shuffledRound(count, round) {
  const order = rawShuffle(count, round);
  // Grenzregel: Tausch nur zwischen Position 0 und 1. Das letzte Element bleibt dadurch
  // unverändert, also reicht für die Vorrunde das reine Mischergebnis.
  if (count > 2 && order[0] === rawShuffle(count, round - 1)[count - 1]) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
}

/** Fisher-Yates-Mischen von 0..count-1, gesteuert von mulberry32(SEED + round). */
function rawShuffle(count, round) {
  const rand = mulberry32(SEED + round);
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Index des Fotos für das Kalenderdatum `ymd` ("YYYY-MM-DD").
 * day = daysBetween(EPOCH, ymd); round = Math.floor(day / count); pos = ((day % count) + count) % count
 *
 * @param {string} ymd
 * @param {number} count
 * @returns {number}
 */
export function photoIndexForDate(ymd, count) {
  const day = daysBetween(EPOCH, ymd);
  const round = Math.floor(day / count);
  const pos = ((day % count) + count) % count;
  return shuffledRound(count, round)[pos];
}
