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

## Farben

Zwei Rollen, bewusst getrennt:

| Variable | Hell | Dunkel | Wofür |
|---|---|---|---|
| `--accent` | `#334155` | `#cbd5e1` | alles Bedienbare: Knöpfe, aktive Navigation, Fokus, Häkchen |
| `--mess` | `#0f766e` | `#2dd4bf` | alles Messende: Fortschrittsringe, Prozente, Zähler, Balken |

Der Akzent ist unbunt, damit er nicht mit einer Aussage verwechselt
wird. Petrol ist damit die einzige Farbe auf dem Schirm und sagt
dadurch etwas. Grün kommt nur noch an einer Stelle vor: ein
Fortschrittsring bei 100%.

`--accent-text` und `--accent-schatten` wandern mit: im Dunkelmodus
wird der Akzent hell, und weisse Schrift auf hellem Knopf wäre
unsichtbar. Vorher standen `color:#fff` und ein violetter Schatten fest
im Stylesheet.

## Symbole

Zwei Listen mit verschiedenen Aufgaben.

**`src/lib/icons.js`** hält rund 280 von Hand gepflegte Zeichen als
`[zeichen, deutsch, englisch]`. Nur sie entscheiden, welches Symbol
beim Anlegen geraten wird — das muss vorhersagbar bleiben und wird
geprüft. Sie enthalten Wörter, die in keiner Unicode-Tabelle stehen:
Migros, Päckliste, Gipfeli.

**`src/lib/symbole-daten.js`** hält alle 1923 Zeichen samt sämtlicher
270 Länderflaggen, in den neun Unicode-Gruppen. Die Datei ist erzeugt,
nicht von Hand geschrieben — Quelle ist `emojibase-data` (Deutsch und
Englisch). Neu erzeugen, falls Unicode nachlegt:

```
npm i emojibase-data          # in einem Arbeitsverzeichnis
node <erzeuger>               # siehe Kommentar in symbole-daten.js
```

Die 186 KB werden erst geladen, wenn jemand die Auswahl öffnet
(`ladeAlleSymbole()`); bis dahin zeigt sie die gepflegten. Je Gruppe
steht zunächst ein Anriss von 56 Zeichen, sonst hingen 1900
Schaltflächen im Baum.

`sucheSymbole(text, liste)` sucht in beiden Sprachen und **bewertet**
die Treffer, statt nur zu filtern: bei zweitausend Zeichen ist die
Reihenfolge wichtiger als die Menge. Ein ganzes Stichwort wiegt am
meisten, ein Wortanfang weniger, ein Fund mitten im Wort am wenigsten.
So steht bei „reisen“ der Globus vor dem Reiskorn — „reis“ ist der
Stamm für beides.

Verglichen wird in beide Richtungen: die gepflegten Stichwörter sind
oft Stämme, getippt wird die Vollform. Höchstens drei Zeichen Abstand,
denn deutsche Endungen sind kurz; ohne diese Grenze fände
„gibtsnicht“ das Stichwort „gibt“. Umlaute werden zusätzlich
ausgeschrieben, damit `oesterreich` dasselbe findet wie `Österreich`.

`rateSymbolAusInhalt(titel, zeilen)` setzt beim Anlegen einer Checkliste
automatisch ein Symbol — nur beim Anlegen, nie über eine selbst
getroffene Wahl hinweg. Vier Regeln halten es ehrlich:

* Ein Stichwort darf ab vier Zeichen auch mitten im Wort stehen, denn im
  Deutschen steckt es oft in einem Kompositum: Wocheneinkauf, Putzplan,
  Päckliste. Kürzere nur als ganzes Wort, sonst fände „eis“ sich in
  „Reise“ wieder.
* Das längste Stichwort gewinnt, Flaggen vor allem anderen: „Reise nach
  Australien“ trifft `reis` und `australien` — die Flagge ist die
  genauere Antwort.

* Der Titel hat Vorrang, solange er etwas aussagt. „Reise nach
  Australien“ bleibt Australien, auch wenn die Liste voller Kleidung
  ist. Heisst sie aber nur „Liste“, „Plan“ oder „Wochenende“, stimmen
  die Einträge ab: „Zelt, Schlafsack, Gaskocher“ weiss mehr als
  „Wochenende“.
* Einigen sich die Einträge auf kein Zeichen, vielleicht auf eine
  Gruppe: „Milch, Brot, Butter, Eier“ trifft vier verschiedene Symbole
  und ist doch eindeutig ein Einkauf. Im Inhalt zählen Flaggen nicht
  besonders — eine Flagge ist eine Aussage über die ganze Liste, und die
  trifft der Titel, nicht ein einzelner „Adapter Italien“.

Passt nichts, bleibt das Feld leer. Lieber kein Symbol als ein falsches.

## Import

`supabase/functions/import-checklist/index.ts` ist die Edge Function, die
eine Webseite, ein Bild, eine PDF oder eingefügten Text auswertet. Sie
läuft auf dem Server, weil der Schlüssel für die Auswertung nicht in den
Browser gehört. Bereitstellen über die Supabase-Oberfläche oder
`supabase functions deploy import-checklist`.

Sie lag lange nur auf dem Server und in keinem Repository — niemand
konnte sehen, was sie tut. Drei Dinge waren daran falsch:

* Sie gab bei jedem Ausgang HTTP 200 zurück, auch wenn sie nichts fand.
  Von aussen war ein leeres Ergebnis nicht von einem geglückten zu
  unterscheiden. Jetzt sagt `meta`, wie viele Einträge herauskamen, ob
  die Antwort abgeschnitten wurde und — wenn nichts kam — warum.
* Sie protokollierte nichts. Jetzt steht die Diagnose im Log: Zahlen und
  Gründe, nie der Inhalt fremder Listen.
* `max_tokens` lag bei 2048. Eine längere Packliste wurde mitten im JSON
  abgeschnitten; die Meldung lautete dann nur „KI-Antwort konnte nicht
  geparst werden“.

## Der Zurück-Knopf

Die App hat keinen Router; die Ansicht steht in einer Variable. Das ist
für vier Ansichten in Ordnung — nur muss der Verlauf des Browsers
mitgeführt werden, sonst verlässt der Zurück-Knopf die App.

Genau das war lange der Fall: `zeige()` benutzte `history.replaceState`,
was den Eintrag *ersetzt*, statt einen neuen anzulegen. Es entstand nie
ein Schritt, zu dem man hätte zurückgehen können, und auf `popstate`
hörte niemand.

Die Staffelung ist dieselbe wie bei Escape — ein Dialog liegt über dem
Detailfenster, dieses über der Seitenleiste, darunter die Ansicht.
„Tiefe“ zählt, wie viel gerade übereinanderliegt. Daraus folgen drei
Fälle:

| Was geschieht | Was mit dem Verlauf passiert |
|---|---|
| Ansicht gewechselt | ein neuer Eintrag (`pushState`) |
| etwas geöffnet | ein neuer Eintrag |
| etwas geschlossen | **kein** neuer Eintrag, sondern `history.go(-n)` |

Der dritte Fall ist der, den man leicht übersieht. Wer einen Dialog mit
einem Knopf schliesst, darf keinen Eintrag erzeugen — sonst stünde im
Verlauf „Dialog offen, Dialog zu“, und der Zurück-Knopf machte den eben
geschlossenen Dialog wieder auf. Man käme nie weg.

`tests/e2e/verlauf.mjs` hält alle Fälle fest, auch den, auf den es
ankommt: ein Dialog über dem Detailfenster, wo zurück nur die oberste
Ebene abräumen darf und nicht gleich zwei.

## Globale Schalter

`global_flags` (Schlüssel/Wert) hält Einstellungen, die für alle gelten.
Lesen darf jedes angemeldete Konto, schreiben nur `is_super_admin()`.
Bisher ein Schlüssel: `trips_enabled`. (Nicht `app_settings` — den Namen
trägt schon eine Tabelle pro Organisation mit app_name, language und
theme. Da jedes Konto eine eigene Organisation bekommt, wäre eine
Einstellung dort nicht global.) Reisen hängt an zwei Ebenen —
erst die Freigabe für alle, dann das Häkchen im eigenen Profil. Ohne die
Freigabe wird das persönliche Häkchen gar nicht erst angezeigt.

## Freigaben beenden und ablehnen

Wer etwas freigegeben bekommt, kann die Freigabe an sich beenden
(Regel `cl_shares_leave`, Kachelmenü „Freigabe beenden“). Gelöscht wird
nur die eigene Zeile; die Checkliste und die Freigaben an andere bleiben.
Zurückholen kann nur, wer geteilt hat.

`profiles.accepts_shares` schaltet das Empfangen ganz ab. Ein Trigger auf
`checklist_shares` weist neue Freigaben dann mit einem Satz im Klartext
ab. Bestehende Freigaben bleiben und lassen sich einzeln beenden.

`010` schliesst ausserdem ein Schlupfloch: `cl_shares_admin` erlaubte
Administratoren *alle* Befehle auf `checklist_shares`. Damit genügten
zwei Schritte, um 005 zu umgehen — eine Freigabe an sich selbst
eintragen, und `can_read/edit/manage_checklist` waren erfüllt. Lesen
bleibt erlaubt, Schreiben nicht.

## Rollen beim Teilen

| Rolle | ansehen | Einträge ändern | archivieren, löschen, weitergeben |
|---|---|---|---|
| `read` | ✓ | | |
| `edit` | ✓ | ✓ | |
| `full` | ✓ | ✓ | ✓ |

Durchgesetzt wird das in der Datenbank (`sql/008_rollen.sql`):
`can_edit_checklist` erlaubt `edit` und `full`, das neue
`can_manage_checklist` nur `full` und die Besitzerin oder den Besitzer.
An letzterem hängen die Regel auf `checklist_shares`, das endgültige
Löschen und der Trigger aus 007.

Die Oberfläche blendet aus, was man nicht darf. Das ist Höflichkeit,
keine Sicherheit: vorher zeigte die App jedem alle Werkzeuge, die
Datenbank verwarf die Schreibversuche stillschweigend, und beim nächsten
Laden war die Änderung weg.

Die Besitzerin oder der Besitzer lässt sich nie übertragen, auch nicht
mit `full`. Was jemand mit vollem Zugriff löscht, landet im Papierkorb
der Besitzerin oder des Besitzers; „Rückgängig“ funktioniert für beide.

## Archiv und Papierkorb

Zwei verschiedene Dinge, die sich dieselben zwei Spalten teilen:

| | `archived` | `deleted_at` | wo sichtbar |
|---|---|---|---|
| aktiv | `false` | `null` | Übersicht |
| archiviert — bewusst abgelegt | `true` | Zeitpunkt | Archiv |
| gelöscht — soll zurückholbar sein | `false` | Zeitpunkt | Papierkorb |

Endgültig entfernt wird nur aus dem Papierkorb heraus, nach einer
Rückfrage. `sql/007_papierkorb.sql` sorgt dafür, dass `deleted_at`,
`archived` und `owner_id` nur von der Besitzerin oder dem Besitzer
geändert werden können — die Regel `checklists_update` erlaubt das
Schreiben sonst auch jedem mit Bearbeitungsrecht, und der wäre damit in
der Lage, eine geteilte Liste aus fremder Sicht verschwinden zu lassen.

## Anmeldung

Zwei Wege: E-Mail mit Passwort, und Google.

Die Passwortregeln stehen in `src/lib/passwort.js` und müssen zu den
Supabase-Einstellungen unter *Authentication → Sign In / Providers →
Email* passen. Der Server entscheidet; die Prüfung im Client sagt nur
vorher, was fehlt, statt die Person in eine Serverfehlermeldung laufen
zu lassen. Ändert sich die Einstellung dort, ändere die Datei mit.

Google einrichten — drei Stellen, in dieser Reihenfolge:

1. **Google Cloud Console** → *APIs & Dienste → Anmeldedaten* → OAuth-
   Client-ID erstellen, Typ *Webanwendung*. Als autorisierten
   Weiterleitungs-URI eintragen:
   `https://hcxqhyswdaycfnxivhnm.supabase.co/auth/v1/callback`
   Danach Client-ID und Client-Secret kopieren.
2. **Supabase** → *Authentication → Sign In / Providers → Google* →
   einschalten, beides einfügen, speichern.
3. **Supabase** → *Authentication → URL Configuration* → die Adresse
   der App unter *Redirect URLs* eintragen, sonst landet man nach der
   Anmeldung nicht wieder in der App.

Im Code ist nichts weiter zu tun: der Knopf ruft `auth.mitGoogle()`,
und `handle_new_user` übernimmt den Namen aus den Google-Daten
(`full_name` beziehungsweise `name`).

## Migrationen

Die Dateien in `sql/` sind idempotent und werden der Reihe nach angewendet.
`005_privacy.sql` ist die Migration, die Administratoren den Blick in fremde
Checklisten entzieht und die Einladungen abschafft.
