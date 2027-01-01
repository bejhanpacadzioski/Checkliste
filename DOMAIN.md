# Eigene Domain für „Checklists by Bejhan"

Stand: 1. Januar 2027. Die IP-Adressen stammen aus der GitHub-Dokumentation
vom selben Tag — prüfe sie nach, falls du das hier viel später liest.

Ausgangslage: Die App läuft auf `bejhanpacadzioski.github.io/Checkliste/`,
ausgeliefert von GitHub Pages aus dem Zweig `main`.

---

## Vorab: was sich ändert und was nicht

| | vorher | nachher |
|---|---|---|
| Adresse | `bejhanpacadzioski.github.io/Checkliste/` | `deine-domain.ch` |
| Wer liefert aus | GitHub Pages | GitHub Pages (unverändert) |
| Wo die Daten liegen | Supabase | Supabase (unverändert) |
| Repository | öffentlich | öffentlich (unverändert) |

Eine Domain ist ein Name, kein Ort. Sie macht das Repository **nicht**
privat und ändert an der Sicherheit nichts. Was sie bringt: Die Adresse
gehört dann dir. Ziehst du später zu einem anderen Hoster um, bleibt sie
dieselbe — und niemand merkt etwas.

Darum lohnt es sich, das **früh** zu tun. Wer die App als PWA auf dem
Startbildschirm hat, dessen Symbol zeigt auf die Adresse von damals.
Ziehst du später ohne eigene Domain um, wird die installierte App still
zur Leiche.

---

## Schritt 1 — Namen wählen und kaufen

Bei einem Schweizer Anbieter wie **Infomaniak**, **Hostpoint** oder
**cyon**; eine `.ch`-Domain kostet grob 10–15 Franken im Jahr. Jeder
andere Registrar geht auch — du brauchst nur Zugriff auf die
DNS-Einstellungen.

Entscheide dabei gleich, ob die App auf der nackten Domain laufen soll
(`checklisten.ch`) oder auf einer Unterdomain (`app.checklisten.ch`).
Das macht bei den DNS-Einträgen einen Unterschied; beides ist unten
beschrieben.

## Schritt 2 — GitHub die Domain nennen

1. Repository → **Settings** → in der Seitenleiste **Pages**
2. Unter **Custom domain** die Domain eintragen, **Save**

GitHub legt daraufhin selbst eine Datei `CNAME` im Wurzelverzeichnis von
`main` an. Das ist ein echter Commit im Repository.

> **Wichtig für mich:** Nach diesem Schritt muss ich `git pull` machen,
> bevor ich wieder etwas pushe — sonst stosse ich mich an diesem Commit.
> Sag mir einfach Bescheid, wenn du so weit bist.

Die Datei überlebt spätere Bauvorgänge, das habe ich geprüft: In
`vite.config.js` steht `emptyOutDir: false`, der Bau räumt das
Wurzelverzeichnis also nicht aus.

## Schritt 3 — DNS-Einträge setzen

Beim Registrar, in der DNS-Verwaltung der Domain.

### Variante A: nackte Domain (`checklisten.ch`)

Vier `A`-Einträge auf `@` (manche Anbieter schreiben dafür die Domain
selbst oder lassen das Feld leer):

```
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

Optional zusätzlich vier `AAAA`-Einträge für IPv6:

```
2606:50c0:8000::153
2606:50c0:8001::153
2606:50c0:8002::153
2606:50c0:8003::153
```

Dazu ein `CNAME`-Eintrag, damit auch `www.checklisten.ch` ankommt:

```
Name: www    →    bejhanpacadzioski.github.io
```

Beachte: **ohne** `/Checkliste` am Ende. Ein CNAME zeigt auf einen
Hostnamen, nicht auf einen Pfad.

### Variante B: Unterdomain (`app.checklisten.ch`)

Einfacher — ein einziger Eintrag:

```
Typ: CNAME    Name: app    →    bejhanpacadzioski.github.io
```

## Schritt 4 — warten, dann HTTPS erzwingen

DNS-Änderungen brauchen bis zu 24 Stunden, meist sind es Minuten. Danach
in **Settings → Pages** das Häkchen **Enforce HTTPS** setzen. Es kann
sein, dass die Option erst nach einigen Stunden anwählbar ist — GitHub
stellt in der Zwischenzeit das Zertifikat aus.

Setze das Häkchen erst, wenn die Seite unter der neuen Adresse schon
erreichbar ist. Sonst sperrst du dich unter Umständen selbst aus.

## Schritt 5 — Supabase nachziehen (**nicht vergessen**)

Das ist der Schritt, den die allgemeinen Anleitungen nicht kennen, und
der Schritt, an dem es sonst am ersten Tag knallt: **Ohne ihn
funktioniert die Anmeldung nicht mehr.**

Die App leitet nach dem Anmelden auf `location.origin + location.pathname`
zurück — sie passt sich also von selbst an die neue Adresse an. Aber
Supabase nimmt nur Rückleitungen an, die auf einer Liste stehen.

Supabase → **Authentication** → **URL Configuration**:

* **Site URL** auf die neue Adresse setzen, z. B. `https://checklisten.ch`
* Unter **Redirect URLs** die neue Adresse ergänzen:
  * `https://checklisten.ch`
  * `https://checklisten.ch/**`
  * `https://www.checklisten.ch/**` (nur bei Variante A)

Die alte Adresse `https://bejhanpacadzioski.github.io/Checkliste/**`
**stehen lassen**, solange noch jemand die App von dort benutzt. Zwei
Einträge nebeneinander sind kein Problem.

Bei Google-Anmeldung: In der Google Cloud Console musst du **nichts**
ändern. Google leitet an Supabase zurück, nicht an deine App — und
Supabases Adresse bleibt dieselbe.

## Schritt 6 — prüfen

1. `https://deine-domain.ch` öffnen, die App muss erscheinen
2. Abmelden und **mit E-Mail neu anmelden** — prüft Schritt 5
3. **Mit Google anmelden** — prüft Schritt 5 für den zweiten Weg
4. Eine Checkliste öffnen, etwas abhaken, neu laden
5. Die App auf den Startbildschirm legen und von dort starten

Läuft Punkt 2 oder 3 ins Leere, fehlt ein Eintrag in den Redirect URLs.

---

## Was du nicht tun musst

* **Nichts am Code umbauen.** Die App baut mit `base: "./"` und
  `start_url: "./index.html"`, also mit relativen Pfaden. Sie läuft unter
  `…github.io/Checkliste/` genauso wie unter `checklisten.ch/`.
* **Nichts neu bauen.** Die ausgelieferten Dateien ändern sich nicht.
* **Nichts an der Datenbank.** Deine Daten hängen am Supabase-Projekt,
  nicht an der Adresse.

## Was schiefgehen kann

| Zeichen | Ursache |
|---|---|
| „Domain does not resolve" in den Pages-Einstellungen | DNS noch nicht verbreitet — abwarten |
| Seite lädt, aber Anmeldung wirft zurück | Schritt 5 vergessen |
| Seite weiss, aber keine Fehlermeldung | beim CNAME den Repositorynamen angehängt |
| HTTPS-Häkchen nicht anwählbar | Zertifikat noch nicht ausgestellt, bis 24 h |
| Alte installierte PWA zeigt alte Adresse | normal; sie muss neu installiert werden |

---

## Und danach?

Mit eigener Domain bist du frei in der Frage, die du vorhin gestellt
hast. Willst du das Repository privat machen, ziehst du die Auslieferung
zu Cloudflare Pages oder Netlify um — beide liefern auch aus privaten
Repositories und kosten nichts. Für deine Nutzerinnen und Nutzer ändert
sich dabei **gar nichts**, weil die Adresse dieselbe bleibt.

Ohne eigene Domain wäre derselbe Umzug ein Adresswechsel mit allem, was
daran hängt.
