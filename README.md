# Checklists by Bejhan

Progressive Web App für Checklisten: anlegen, abhaken, teilen, als PDF
exportieren. Vue 3 im Frontend, Supabase (Postgres) als Backend,
ausgeliefert über GitHub Pages.

## Aufbau

```
src/
  index.html          Einstiegsseite (Vite-Vorlage)
  main.js             Startpunkt: Vue, Pinia, Schreibwächter, Service Worker
  App.vue             Rahmen: Navigation, Seitenleiste, untere Leiste
  style.css           App-weite Gestaltung
  lib/                Ohne Vue und ohne DOM, damit ohne Browser testbar
    supabase.js         Client + Schreibwächter
    format.js           Datum, Prozente, Dateinamen, E-Mail-Prüfung
    pdf.js              Beide PDF-Wege (Druck und Ankreuzfelder)
    caret.js            Cursorposition aus einem Klick berechnen
    version.js          Version und Baustand (beim Bauen eingesetzt)
  stores/             Zustand und Datenbankzugriffe (Pinia)
  views/              Eine Datei je Ansicht
  components/         Wiederverwendbare Bausteine
sql/                  Migrationen, fortlaufend nummeriert
tests/
  unit/               Vitest, ohne Browser
  e2e/                Playwright gegen den gebauten Stand
```

Gebaut wird **in das Wurzelverzeichnis** (`index.html`, `assets/`, `sw.js`),
nicht nach `dist/`. Grund: GitHub Pages liefert diese Seite vom Branch aus.
Das Ergebnis des Bauens gehört deshalb mit in den Commit; die CI prüft, dass
es zum Quellcode passt.

## Entwickeln

```bash
npm install
npm run dev        # Entwicklungsserver mit sofortiger Aktualisierung
npm run test       # Unit-Tests
npm run build      # erzeugt index.html, assets/, sw.js, manifest.json
```

Browser-Tests gegen den gebauten Stand:

```bash
npm run build
npx http-server . -p 8899 --silent &
node tests/e2e/smoke.mjs
```

## Version und Baustand

Beide stehen in `package.json` (`version`, `buildStamp`) und werden beim
Bauen in die App, den Service Worker und `manifest.json` eingesetzt. Bei
jeder Änderung beide hochzählen beziehungsweise aktualisieren — die App
zeigt sie unten in der Seitenleiste an, damit erkennbar ist, welcher Stand
gerade läuft.

Der Service Worker führt eine feste Liste der Dateien, die er vorhält, und
wird darum beim Bauen erzeugt. Von Hand ändern bringt nichts.

## Zugriffsregeln

Die Regeln liegen in der Datenbank (Row Level Security), nicht im Client —
der Client kann sie nicht umgehen.

* Eine Checkliste sieht, wem sie gehört, und wer eine ausdrückliche
  Freigabe hat. **Sonst niemand, Administratoren eingeschlossen.**
* Geteilt wird über die E-Mail-Adresse, und nur an Personen mit Konto.
  Es gibt keine Vorschlagsliste (sie würde fremde Adressen verraten) und
  keine Einladung für Adressen ohne Konto (sie würde eine fremde Adresse
  mit Inhalten verknüpfen, bevor ihr Inhaber zustimmen kann).
* Die Rolle „Admin“ verwaltet Personen und Rollen, nicht deren Inhalte.

## Migrationen

Die Dateien in `sql/` sind idempotent und werden der Reihe nach angewendet.
`005_privacy.sql` ist die Migration, die Administratoren den Blick in fremde
Checklisten entzieht und die Einladungen abschafft.
