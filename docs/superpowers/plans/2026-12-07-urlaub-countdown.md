# Kreta-Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine statische Webseite auf GitHub Pages zählt bis zum 18.05.2027 (Kreta) herunter, zeigt täglich ein zufällig gewähltes, verschlüsseltes Familienfoto und erzeugt per Knopfdruck ein teilbares Tagesbild für WhatsApp.

**Architecture:** Ein lokales Node-Skript verkleinert die Originale, entfernt Metadaten und verschlüsselt sie mit AES-GCM nach `site/photos/`. Die Seite (`site/`, reines ES-Module-JS ohne Build) liest den Schlüssel aus dem URL-Fragment, entschlüsselt im Browser per Web Crypto und rendert Foto + Countdown. Die Logikmodule sind in Node und im Browser identisch nutzbar (beide haben `globalThis.crypto.subtle`) und werden mit `node:test` getestet.

**Tech Stack:** Node 24 (`node:test`, Web Crypto), `sharp` (nur Dev, Bildverarbeitung), Vanilla HTML/CSS/JS, GitHub Pages via GitHub Actions, `gh` CLI.

**Spec:** `docs/superpowers/specs/2026-12-07-urlaub-countdown-design.md`

## Global Constraints

- Projektwurzel: `C:\KI Projekte\Urlaub Countdown`; Originale in `Bilder/` werden **nie** committet (`.gitignore`), ebenso `secret.key` und `node_modules/`.
- Zieldatum `2027-05-18`, Zeitzone `Europe/Berlin`, Zählung in ganzen Kalendertagen.
- Texte (exakt): `n > 1` → `Noch ${n} Tage bis Kreta`; `n === 1` → `Morgen geht's nach Kreta!`; `n === 0` → `Heute geht's nach Kreta!`; `n < 0` → `Wir sind auf Kreta 🌞`.
- Fotos: lange Kante max. 1600 px, JPEG, < 300 KB, EXIF/GPS entfernt, Ausrichtung korrigiert.
- Verschlüsselung: AES-GCM 256 Bit, 12-Byte-IV pro Datei, Dateiformat `iv || ciphertext`; Schlüssel als base64url im Fragment `#k=<key>`.
- Öffentliche Linkvorschau (`og:image`) zeigt **kein** privates Foto.
- Repo: `chweismann-dev/kreta-countdown`, öffentlich, Pages-Quelle = Ordner `site/` via Actions.
- Alle UI-Texte auf Deutsch.

## Review Focus

1. **Link ohne, mit falschem oder abgeschnittenem Schlüssel** → freundlicher Hinweis „Bitte öffne den Link aus der Familiengruppe.“, kein kaputtes Bild, keine Konsolen-Exception ohne Behandlung. (Task 1 Test `decrypt rejects wrong key`, Task 5 Check)
2. **Gerät in anderer Zeitzone bzw. kurz nach Mitternacht** → Tageswechsel immer nach Berliner Zeit, alle sehen dasselbe Foto. (Task 2 Test `uses Berlin date across UTC midnight`)
3. **Hochkant-Fotos mit EXIF-Rotation** → erscheinen richtig herum. (Task 4 Test `applies EXIF orientation`)
4. **Datum vor Start oder nach dem Urlaub** → Fotoauswahl liefert trotzdem einen gültigen Index. (Task 3 Test `valid for negative and far-future days`)
5. **Browser ohne Datei-Teilen (Desktop, ältere Handys)** → Knopf lädt das Bild stattdessen herunter. (Task 6 Check)

---

### Task 1: Projekt-Setup und Krypto-Modul

**Files:**
- Create: `.gitignore`, `package.json`, `site/js/crypto.js`
- Test: `tests/crypto.test.mjs`

**Interfaces:**
- Produces (`site/js/crypto.js`):
  - `generateKey(): Promise<string>`: neuer Schlüssel als base64url (43 Zeichen)
  - `importKey(b64url: string): Promise<CryptoKey>`: wirft bei ungültiger Länge/Format
  - `encryptBytes(key: CryptoKey, bytes: Uint8Array): Promise<Uint8Array>` → `iv || ciphertext`
  - `decryptBytes(key: CryptoKey, data: Uint8Array): Promise<Uint8Array>` → wirft bei falschem Schlüssel

- [ ] **Step 1:** `git init`; `.gitignore` mit `Bilder/`, `secret.key`, `node_modules/`. `package.json`: `"type": "module"`, Script `"test": "node --test tests/"`, Dev-Dependency `sharp`. `npm install`.
- [ ] **Step 2: Failing tests** in `tests/crypto.test.mjs`:
  - `roundtrip`: `decryptBytes(k, await encryptBytes(k, bytes))` ist byte-gleich zu `bytes`
  - `fresh iv`: zweimal dasselbe verschlüsseln → unterschiedliche Ergebnisse
  - `decrypt rejects wrong key`: `await assert.rejects(decryptBytes(k2, enc))`
  - `importKey rejects garbage`: `assert.rejects(importKey("abc"))`
- [ ] **Step 3:** `npm test` → FAIL (Modul fehlt).
- [ ] **Step 4:** `site/js/crypto.js` implementieren, nur `globalThis.crypto.subtle` (keine Node-Imports, damit es im Browser läuft).
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: Projekt-Setup und AES-GCM-Kryptomodul`.

### Task 2: Countdown-Logik

**Files:**
- Create: `site/js/countdown.js`
- Test: `tests/countdown.test.mjs`

**Interfaces:**
- Produces:
  - `TARGET_DATE = "2027-05-18"`
  - `berlinDateString(now: Date): string` → `"YYYY-MM-DD"` in Europe/Berlin (via `Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Berlin"})`)
  - `daysBetween(fromYmd: string, toYmd: string): number`: Differenz über UTC-Mitternacht der beiden Daten
  - `daysUntilTrip(now: Date): number` = `daysBetween(berlinDateString(now), TARGET_DATE)`
  - `countdownText(days: number): string`: exakte Texte aus Global Constraints

- [ ] **Step 1: Failing tests:**
  - `daysUntilTrip(new Date("2026-12-07T10:00:00Z")) === 162`
  - `uses Berlin date across UTC midnight`: `daysUntilTrip(new Date("2027-05-17T22:30:00Z")) === 0` (Berlin ist schon 18.05., Sommerzeit)
  - `across DST switch`: `daysBetween("2027-03-27", "2027-03-29") === 2`
  - `countdownText`: 162 → `"Noch 162 Tage bis Kreta"`, 1 → `"Morgen geht's nach Kreta!"`, 0 → `"Heute geht's nach Kreta!"`, -3 → `"Wir sind auf Kreta 🌞"`
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: Countdown nach Berliner Kalendertagen`.

### Task 3: Zufälliges Foto des Tages (Beitrag des Besitzers)

**Files:**
- Create: `site/js/photoOfDay.js`
- Test: `tests/photoOfDay.test.mjs`

**Interfaces:**
- Consumes: `daysBetween` (Task 2)
- Produces:
  - `EPOCH = "2026-12-07"`, `SEED = 20270518`
  - `mulberry32(seed: number): () => number`: deterministischer PRNG in [0,1) (Vorlage von Claude)
  - `shuffledRound(count: number, round: number): number[]`: Permutation von `0..count-1` für Runde `round`, Seed `SEED + round`
  - `photoIndexForDate(ymd: string, count: number): number`: `day = daysBetween(EPOCH, ymd)`, `round = Math.floor(day / count)`, `pos = ((day % count) + count) % count`

- [ ] **Step 1:** Claude legt Datei mit `mulberry32` und Signaturen an, Rümpfe von `shuffledRound`/`photoIndexForDate` als `TODO(Besitzer)`.
- [ ] **Step 2: Failing tests (Claude):**
  - `deterministic`: zwei Aufrufe mit gleichem Datum → gleicher Index
  - `each photo once per round`: Indizes für 24 aufeinanderfolgende Tage ab `EPOCH` = Menge `{0..23}`
  - `no repeat at round boundary`: für Runden 0–10: letzter Index der Runde ≠ erster der nächsten
  - `valid for negative and far-future days`: `"2026-01-01"` und `"2030-01-01"` → ganzzahlig in `[0, 24)`
  - `not identity order`: `shuffledRound(24, 0)` ≠ `[0..23]`
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4: Besitzer** implementiert `shuffledRound` (Fisher-Yates mit `mulberry32`) und die Grenzregel (Tausch, falls erstes Element = letztes der Vorrunde) sowie `photoIndexForDate`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: zufälliges, für alle gleiches Foto des Tages`.

### Task 4: Vorbereitungs-Skript (Verkleinern + Verschlüsseln)

**Files:**
- Create: `tools/prepare.mjs`
- Test: `tests/prepare.test.mjs`

**Interfaces:**
- Consumes: `generateKey`, `importKey`, `encryptBytes`, `decryptBytes` (Task 1)
- Produces:
  - `processImage(inputPath: string): Promise<Buffer>`: `sharp(...).rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).jpeg({quality:78, mozjpeg:true})`, ohne `withMetadata` (entfernt EXIF/GPS); falls > 300 KB, Qualität in 8er-Schritten senken
  - `prepareAll({srcDir, outDir, key}): Promise<{count: number}>`: schreibt `outDir/NN.bin` (zweistellig, sortiert nach Dateiname) + `outDir/manifest.json` = `{"count": N, "files": ["00.bin", ...]}`, löscht vorher alte `*.bin`
  - CLI: `node tools/prepare.mjs [--new-key]` → liest/erzeugt `secret.key`, verarbeitet `Bilder/` → `site/photos/`, gibt `Familien-Link: https://chweismann-dev.github.io/kreta-countdown/#k=<key>` aus
  - `npm run prepare-photos` in `package.json`

- [ ] **Step 1: Failing tests** (Fixtures per `sharp` im Temp-Ordner erzeugt):
  - `strips metadata and shrinks`: 4000×3000-JPEG mit GPS-EXIF → Ergebnis ≤ 1600 lange Kante, < 300 KB, `(await sharp(out).metadata()).exif === undefined`
  - `applies EXIF orientation`: 400×200 mit `orientation: 6` → Ergebnis 200×400
  - `prepareAll roundtrip`: 2 Fixtures → `manifest.count === 2`, `decryptBytes` von `00.bin` ergibt gültiges JPEG (beginnt mit `FF D8`)
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Echtlauf `npm run prepare-photos` → 24 `.bin` in `site/photos/`, Link wird ausgegeben; `git status` zeigt weder `Bilder/` noch `secret.key`.
- [ ] **Step 6:** Commit `feat: Fotos verkleinern, Metadaten entfernen, verschlüsseln` (inkl. `site/photos/`).

### Task 5: Webseite (Anzeige)

**Files:**
- Create: `site/index.html`, `site/style.css`, `site/js/app.js`

**Interfaces:**
- Consumes: `importKey`, `decryptBytes` (Task 1); `daysUntilTrip`, `countdownText`, `berlinDateString` (Task 2); `photoIndexForDate` (Task 3); `site/photos/manifest.json` (Task 4)
- Produces: `app.js` exportiert `currentPhotoBlobUrl` / `currentText` für Task 6 (oder ruft `setupShare(img, text)` auf).

- [ ] **Step 1:** Gestaltung mit Skill `frontend-design`: mobil zuerst, mediterran (Ägäisblau, Weiß, warmes Sand), große Tageszahl, Foto vollflächig mit Text darüber.
- [ ] **Step 2:** `app.js`: Schlüssel aus `location.hash` (`k=`) → Manifest → `photos/${files[i]}` → entschlüsseln → `<img src=blobURL>`; Countdown-Text; Fehlerfall (kein/falscher Schlüssel, Netzwerk) zeigt `Bitte öffne den Link aus der Familiengruppe.` und den Countdown ohne Foto.
- [ ] **Step 3: Check lokal:** `python -m http.server 8080 -d site`, im Browser:
  - mit Link aus Task 4 → Foto + `Noch 162 Tage bis Kreta`
  - ohne `#k=` → Hinweistext
  - mit verändertem Schlüssel → Hinweistext, keine unbehandelte Exception in der Konsole
  - Breite 375 px → kein horizontales Scrollen
- [ ] **Step 4:** Commit `feat: Countdown-Seite mit entschlüsseltem Tagesfoto`.

### Task 6: „Heute teilen“-Bild

**Files:**
- Create: `site/js/share.js`
- Modify: `site/index.html`, `site/js/app.js`

**Interfaces:**
- Consumes: geladenes `HTMLImageElement`, `countdownText(...)`
- Produces:
  - `renderShareImage(img: HTMLImageElement, text: string): Promise<Blob>`: Canvas 1080×1350 (4:5), Foto `cover`-zugeschnitten, unten Verlauf + Text, kleine Zeile `Kreta · 18.05.2027`; JPEG-Qualität 0.85
  - `shareOrDownload(blob: Blob, fileName: string): Promise<void>`: `navigator.canShare({files})` → `navigator.share({files, text})`, sonst Download per `<a download>`; Abbruch durch Nutzer (`AbortError`) still ignorieren

- [ ] **Step 1:** Implementieren; Knopf `Heute teilen` erst aktiv, wenn das Foto geladen ist.
- [ ] **Step 2: Check:** am Desktop → Datei `kreta-countdown-2026-12-07.jpg` wird geladen, Bild sieht richtig aus (Text lesbar, Foto nicht verzerrt, Hochkant-Foto ok).
- [ ] **Step 3:** Commit `feat: Tagesbild zum Teilen in WhatsApp`.

### Task 7: Linkvorschau, Deploy, Live-Check

**Files:**
- Create: `tools/make-og.mjs`, `site/og.png`, `.github/workflows/pages.yml`
- Modify: `site/index.html` (Meta-Tags), `package.json`

**Interfaces:**
- Produces: Live-URL `https://chweismann-dev.github.io/kreta-countdown/`

- [ ] **Step 1:** `tools/make-og.mjs` rendert per `sharp` aus Inline-SVG ein 1200×630-`og.png` (Meer/Sonne-Grafik, Text `Countdown bis Kreta`), **keine** Fotos. Meta-Tags: `og:title` `Countdown bis Kreta 🌊`, `og:description` `Jeden Tag ein neues Urlaubsfoto`, `og:image` absolute URL, `<meta name="robots" content="noindex">`.
- [ ] **Step 2:** `pages.yml`: `actions/upload-pages-artifact` mit `path: site`, `actions/deploy-pages`; Trigger `push` auf `main`.
- [ ] **Step 3:** `gh repo create chweismann-dev/kreta-countdown --public --source . --push`; Pages-Quelle auf Actions setzen (`gh api -X POST repos/chweismann-dev/kreta-countdown/pages -f build_type=workflow`).
- [ ] **Step 4: Live-Check:** Workflow grün (`gh run watch`); Live-URL mit Schlüssel zeigt Foto; ohne Schlüssel Hinweis; im öffentlichen Repo liegt keine `.jpg` und kein `secret.key` (`git ls-files | grep -iE "jpe?g|secret"` → leer).
- [ ] **Step 5:** Commit/Push; Besitzer erhält Familien-Link und Kurzanleitung (Link einmal posten, täglich „Heute teilen“ → WhatsApp → Familiengruppe).
