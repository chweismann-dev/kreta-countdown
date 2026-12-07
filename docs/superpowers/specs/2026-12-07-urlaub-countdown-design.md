# Urlaubs-Countdown Kreta – Design

Stand: 2026-12-07

## Absicht
Eine kleine Webseite zählt bis zum Kreta-Urlaub am **18.05.2027** herunter und zeigt jeden Tag ein anderes
Familienfoto aus dem letzten Kreta-Urlaub (Mai 2026). Die Familie soll sich in der WhatsApp-Gruppe
gemeinsam darauf freuen: Jeden Tag erscheint dort ein neues Bild mit dem Countdown.

## Ziele
- Kostenlos gehostet und dauerhaft erreichbar.
- Die privaten Fotos sind nur für Personen mit dem Familien-Link sichtbar.
- Im Chat erscheint täglich ein **echtes Bild** (Foto + Countdown-Text), das niemand antippen muss.
- Der tägliche Aufwand für den Besitzer beträgt höchstens ein paar Fingertipps.
- Auf dem Handy schnell und gut bedienbar.

## Nicht-Ziele
- Kein automatisches Posten in WhatsApp (kostenlos für private Gruppen nicht möglich).
- Kein Login und keine Benutzerverwaltung.
- Kein Bearbeiten oder Hochladen von Fotos über die Webseite.

## Anti-Ziele (wäre trotz funktionierender Technik ein Fehlschlag)
- Private Fotos liegen unverschlüsselt öffentlich im Netz oder im Repository.
- Ein privates Foto erscheint in der öffentlichen WhatsApp-Linkvorschau.
- Familienmitglieder müssen sich anmelden oder etwas installieren.

## Rahmenbedingungen
- Hosting: GitHub Pages (öffentliches Repo, Konto `chweismann-dev`, `gh` ist angemeldet).
- Werkzeuge lokal: Node 24, Python 3.14, git.
- Quelle: 24 JPGs (je 1–2 MB) in `Bilder/`. **Die Originale kommen nie ins Repo** (`.gitignore`).

## Ansätze
| Ansatz | Kurz | Bewertung |
|---|---|---|
| **A – GitHub Pages + verschlüsselte Fotos + Teilen-Knopf** | Fotos AES-verschlüsselt, Schlüssel im `#`-Fragment des Links, Knopf erzeugt Tagesbild für WhatsApp | **Gewählt (Entscheidung Claude, vom Besitzer delegiert).** Kostenlos, kein Login, echtes Bild im Chat |
| B – Cloudflare Pages + Access | E-Mail-Code-Login | Sicherer Zugang, aber zu hohe Hürde für die Familie |
| C – GitHub Pages ohne Schutz | „Geheimer“ Link | Fotos öffentlich im Repo, verworfen |

## Design

### Bausteine
1. **Vorbereitungs-Skript** (`tools/prepare.mjs`, Node), lokal ausgeführt:
   - Verkleinert jedes Foto (lange Kante ca. 1600 px, JPEG, Ziel unter 300 KB, EXIF inkl. GPS entfernen,
     Ausrichtung korrigieren).
   - Verschlüsselt jedes Foto mit AES-GCM (256 Bit, eigener IV pro Datei) und schreibt `site/photos/NN.bin`.
   - Schreibt `site/photos/manifest.json` (nur Anzahl/Dateinamen, keine Inhalte).
   - Erzeugt beim ersten Lauf einen zufälligen Schlüssel, speichert ihn lokal in `secret.key` (gitignored)
     und gibt den fertigen Familien-Link aus.
2. **Webseite** (`site/`, reines HTML/CSS/JS, kein Build-Schritt):
   - Liest den Schlüssel aus `location.hash`, lädt das Foto des Tages, entschlüsselt es mit Web Crypto.
   - Zeigt das Foto groß und den Countdown („Noch 162 Tage bis Kreta“).
   - Knopf **„Heute teilen“**: zeichnet Foto und Countdown-Text auf ein Canvas und teilt das Bild per Web
     Share API (Handy → WhatsApp). Fallback am Desktop: Bild herunterladen.
   - Ohne oder mit falschem Schlüssel: freundlicher Hinweis „Bitte den Link aus der Familiengruppe öffnen“,
     kein Fehlerbild.
   - Öffentliche Linkvorschau (Open Graph): neutrales, selbst erzeugtes Grafikbild (Kreta-Motiv/Text), **kein
     privates Foto**.
3. **Hosting**: Repo mit `site/` als Pages-Quelle (GitHub Actions oder `docs/`-Ordner, Wahl beim Bau).

### Verhalten des Countdowns (Entscheidungen Claude, korrigierbar)
- Ziel: 18.05.2027, gezählt in **ganzen Kalendertagen** nach deutscher Zeit (Europe/Berlin).
- Am Abreisetag: „Heute geht's nach Kreta!“; danach: „Wir sind auf Kreta 🌞“ (Seite bleibt bestehen).
- **Foto des Tages:** hängt nur vom Datum ab, damit alle am selben Tag dasselbe Bild sehen. Rund 162 Tage bei
  24 Fotos bedeutet, dass jedes Foto etwa 6–7-mal vorkommt. **Auswahl zufällig (Entscheidung Besitzer).**
  Umsetzung (Entscheidung Claude): Pseudozufall mit fester Startzahl (Seed). Die Reihenfolge wirkt
  dadurch zufällig, ist aber für alle Familienmitglieder am selben Tag gleich. Die 24 Fotos werden
  rundenweise gemischt, sodass kein Foto doppelt kommt, bevor alle einmal dran waren.

### Sicherheit
- Öffentlich sind nur verschlüsselte Bytes und der Code. Der Schlüssel steht ausschließlich im Link-Fragment,
  das Browser nie an Server senden.
- Schlüssel kompromittiert (Link weitergeleitet): Skript mit `--new-key` neu ausführen, deployen, neuen Link
  posten.
- Grenze: Wer den Link hat, sieht alle Fotos. Für eine Familiengruppe ist das so gewollt.

## Dem Bauenden überlassen
- Visuelle Gestaltung (mediterran, ruhig, mobil zuerst), Schriften, Animationen.
- Konkrete Bibliothek zum Verkleinern (`sharp` o. Ä.).
- Deploy-Variante für GitHub Pages; Repo-Name (Vorschlag: `kreta-countdown`).
