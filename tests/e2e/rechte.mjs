/* Die App zeigte jedem alles: Häkchen, Eingabefelder, Löschen, Teilen —
   auch mit reinem Leserecht. Die Datenbank wies die Schreibversuche
   still ab (0 Zeilen geändert, keine Fehlermeldung), die App stellte
   die Änderung trotzdem dar, und beim nächsten Laden war sie weg.

   Drei Rollen:
     read — ansehen
     edit — Einträge ändern
     full — zusätzlich löschen, archivieren, weitergeben            */
import {starteBrowser} from "./browser.js";
import {stubbe, standardDaten} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";
let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await starteBrowser();

async function oeffne(titel, {tab = "mine", recht = null} = {}) {
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  const d = standardDaten();
  if (recht) d.checklist_shares.find(s => s.checklist_id === "c3").permission = recht;
  await stubbe(page, d);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(800);
  if (tab === "shared") {
    await page.click('.cl-tabs button:has-text("Geteilt")');
    await page.waitForTimeout(900);
  }
  await page.click(`.cl-card:has-text("${titel}") .cl-body`);
  await page.waitForTimeout(1200);
  return page;
}

/* Was die geöffnete Liste an Werkzeugen anbietet */
const werkzeuge = page => page.evaluate(() => ({
  titelAenderbar:  !!document.querySelector(".detail-title.inline-edit, .detail-title[contenteditable]"),
  symbolknopf:     !!document.querySelector(".sym-btn"),
  teilen:          !!document.querySelector('.detail-actions button[title="Teilen"]'),
  pdf:             !!document.querySelector('.detail-actions button[title="Als PDF exportieren"]'),
  eingabefelder:   document.querySelectorAll("#detailBody .item-add input").length,
  haken:           document.querySelectorAll('#detailBody input[type=checkbox]').length,
  hakenGesperrt:   [...document.querySelectorAll('#detailBody input[type=checkbox]')].every(c => c.disabled),
  loeschknoepfe:   document.querySelectorAll("#detailBody .item-del, #detailBody .cat-del-btn").length,
  griffe:          document.querySelectorAll("#detailBody .griff").length,
  kategorieKnopf:  !!document.querySelector('#detailBody ~ *, .detail-body')
                     || [...document.querySelectorAll("button")].some(b => /Kategorie hinzufügen/.test(b.textContent)),
  hinweis:         !!document.querySelector(".nur-lesen")
}));

// ─── Eigene Liste: alles offen ────────────────────────────────────────
console.log("=== Eigene Liste ===");
{
  const page = await oeffne("Päckliste Südtirol");
  const w = await werkzeuge(page);
  pruefe(w.teilen, "Teilen steht bereit");
  pruefe(w.symbolknopf, "Symbol lässt sich wählen");
  pruefe(w.eingabefelder >= 3, w.eingabefelder + " Eingabefelder");
  pruefe(w.loeschknoepfe > 0, w.loeschknoepfe + " Löschknöpfe");
  pruefe(!w.hinweis, "kein Nur-Lesen-Hinweis");
  pruefe(!w.hakenGesperrt, "Häkchen sind bedienbar");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Nur Lesen: kein einziges Werkzeug ────────────────────────────────
console.log("\n=== Geteilt mit Leserecht ===");
{
  const page = await oeffne("Andreas Vorrat", {tab: "shared"});
  const w = await werkzeuge(page);
  pruefe(w.hinweis, "die App sagt, dass nur Ansehen möglich ist");
  pruefe(!w.teilen, "Teilen fehlt");
  pruefe(!w.symbolknopf, "Symbolknopf fehlt");
  pruefe(w.eingabefelder === 0, "kein Eingabefeld (" + w.eingabefelder + ")");
  pruefe(w.loeschknoepfe === 0, "kein Löschknopf (" + w.loeschknoepfe + ")");
  pruefe(w.griffe === 0, "keine Verschiebegriffe (" + w.griffe + ")");
  pruefe(w.haken > 0 && w.hakenGesperrt, "Häkchen sichtbar, aber gesperrt");
  pruefe(w.pdf, "PDF-Export bleibt möglich — der ändert nichts");
  pruefe((await page.textContent("#detailBody")).includes("Mehl"), "der Inhalt ist lesbar");

  await page.click('#detailBody input[type=checkbox]', {force: true}).catch(() => {});
  await page.waitForTimeout(600);
  const i5 = page.__db.checklist_items.find(i => i.id === "i5");
  pruefe(i5 && !i5.is_checked, "ein erzwungener Klick ändert nichts an den Daten");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Bearbeiten: ändern ja, verwalten nein ────────────────────────────
console.log("\n=== Geteilt mit Bearbeitungsrecht ===");
{
  const page = await oeffne("Andreas Vorrat", {tab: "shared", recht: "edit"});
  const w = await werkzeuge(page);
  pruefe(!w.hinweis, "kein Nur-Lesen-Hinweis");
  pruefe(w.eingabefelder > 0, "Eingabefeld da (" + w.eingabefelder + ")");
  pruefe(w.loeschknoepfe > 0, "Einträge löschbar");
  pruefe(!w.hakenGesperrt, "Häkchen bedienbar");
  pruefe(!w.teilen, "aber Teilen fehlt — das braucht vollen Zugriff");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Vollen Zugriff: wie eine eigene Liste ────────────────────────────
console.log("\n=== Geteilt mit vollem Zugriff ===");
{
  const page = await oeffne("Gemeinsame Planung", {tab: "shared"});
  const w = await werkzeuge(page);
  pruefe(w.teilen, "Teilen steht bereit");
  pruefe(w.eingabefelder > 0, "Einträge hinzufügbar");
  pruefe(!w.hinweis, "kein Nur-Lesen-Hinweis");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Die Kacheln: Abzeichen und Menü ──────────────────────────────────
console.log("\n=== Kachelansicht ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(800);
  await page.click('.cl-tabs button:has-text("Geteilt")');
  await page.waitForTimeout(1000);

  const text = await page.textContent(".cl-grid");
  pruefe(text.includes("Lesen"), "die gelesene Liste trägt das Abzeichen „Lesen“");
  pruefe(text.includes("Vollen Zugriff"), "die andere „Vollen Zugriff“");

  await page.click('.cl-card:has-text("Andreas Vorrat") .menu-knopf');
  await page.waitForTimeout(300);
  let eintraege = await page.$$eval('.cl-card:has-text("Andreas Vorrat") .menu-liste button',
    bs => bs.map(b => b.textContent.trim()));
  pruefe(!eintraege.some(e => /Löschen|Archivieren/.test(e)),
    "mit Leserecht kein Löschen und kein Archivieren: " + eintraege.join(", "));
  pruefe(eintraege.some(e => /Duplizieren/.test(e)),
    "Duplizieren bleibt — das legt eine eigene Kopie an");

  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.click('.cl-card:has-text("Gemeinsame Planung") .menu-knopf');
  await page.waitForTimeout(300);
  eintraege = await page.$$eval('.cl-card:has-text("Gemeinsame Planung") .menu-liste button',
    bs => bs.map(b => b.textContent.trim()));
  pruefe(eintraege.some(e => /Papierkorb|Löschen/.test(e)),
    "mit vollem Zugriff ist Löschen da: " + eintraege.join(", "));
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Der Teilen-Dialog kennt drei Rollen ──────────────────────────────
console.log("\n=== Teilen-Dialog ===");
{
  const page = await oeffne("Päckliste Südtirol");
  await page.click('.detail-actions button[title="Teilen"]');
  await page.waitForTimeout(800);
  const rollen = await page.$$eval(".share-panel select option, #sharePanel select option",
    os => [...new Set(os.map(o => o.value))]);
  pruefe(rollen.includes("read") && rollen.includes("edit") && rollen.includes("full"),
    "alle drei Rollen wählbar: " + rollen.join(", "));
  const texte = await page.$$eval(".share-panel select option, #sharePanel select option",
    os => os.map(o => o.textContent.trim()));
  pruefe(texte.some(t => /Vollen Zugriff/.test(t) && /löschen/i.test(t) && /weitergeben/i.test(t)),
    "und die volle Rolle erklärt, was sie bedeutet");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Die Startseite rechnet nur mit eigenen Listen ────────────────────
/* Vorher wurden Fortschritt und offene Einträge aus `liste` berechnet,
   und darin stand, je nach Reiter, mal die eigene, mal die geteilte
   Liste. Wer einmal auf „Geteilt mit mir“ war, sah auf der Startseite
   fremde Einträge. Dasselbe beim Suchen. */
console.log("\n=== Startseite bleibt bei den eigenen Listen ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);

  const start = () => page.evaluate(() => ({
    text: document.querySelector("#app").innerText,
    kacheln: [...document.querySelectorAll(".kachel .k-titel")].map(k => k.innerText.trim())
  }));

  const vorher = await start();
  pruefe(vorher.kacheln.some(k => /Päckliste/.test(k)), "eigene Liste als Kachel: " + vorher.kacheln.join(" · "));
  pruefe(!vorher.text.includes("Mehl"), "kein fremder Eintrag auf der Startseite");

  // Auf „Geteilt mit mir“ und wieder zurück
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(800);
  await page.click('.cl-tabs button:has-text("Geteilt")');
  await page.waitForTimeout(1000);
  await page.click('.nav-item:has-text("Dashboard")');
  await page.waitForTimeout(1000);

  const nachher = await start();
  pruefe(!nachher.text.includes("Mehl"), "auch danach kein „Mehl“ aus Andreas Liste");
  pruefe(!nachher.text.includes("Termin suchen"), "und kein „Termin suchen“");
  pruefe(!nachher.kacheln.some(k => /Andreas Vorrat|Gemeinsame Planung/.test(k)),
    "keine fremden Kacheln: " + nachher.kacheln.join(" · "));
  pruefe(nachher.kacheln.join() === vorher.kacheln.join(),
    "die Startseite sieht aus wie vorher");

  // Dasselbe nach einer Suche, die alles bis auf eine Liste wegfiltert
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(700);
  await page.click('.cl-tabs button:has-text("Meine")');
  await page.waitForTimeout(900);
  await page.fill('.suchzeile input', "Wocheneinkauf");
  await page.waitForTimeout(1200);
  await page.click('.nav-item:has-text("Dashboard")');
  await page.waitForTimeout(1000);
  const nachSuche = await start();
  pruefe(nachSuche.kacheln.join() === vorher.kacheln.join(),
    "eine Suche verkleinert die Startseite nicht: " + nachSuche.kacheln.join(" · "));
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Freigabe an sich selbst beenden ──────────────────────────────────
console.log("\n=== Freigabe beenden ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(800);

  // Bei eigenen Listen darf das nicht angeboten werden
  await page.click('.cl-card:has-text("Päckliste Südtirol") .menu-knopf');
  await page.waitForTimeout(300);
  const eigene = await page.$$eval('.cl-card:has-text("Päckliste Südtirol") .menu-liste button',
    bs => bs.map(b => b.textContent.trim()));
  pruefe(!eigene.some(e => /Freigabe beenden/.test(e)),
    "bei der eigenen Liste kein „Freigabe beenden“: " + eigene.join(", "));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  await page.click('.cl-tabs button:has-text("Geteilt")');
  await page.waitForTimeout(1000);
  pruefe(page.__db.checklist_shares.length === 2, "vorher zwei Freigaben an mich");

  await page.click('.cl-card:has-text("Andreas Vorrat") .menu-knopf');
  await page.waitForTimeout(300);
  const geteilte = await page.$$eval('.cl-card:has-text("Andreas Vorrat") .menu-liste button',
    bs => bs.map(b => b.textContent.trim()));
  pruefe(geteilte.some(e => /Freigabe beenden/.test(e)),
    "bei der geteilten Liste steht es da: " + geteilte.join(", "));

  await page.click('.cl-card:has-text("Andreas Vorrat") .menu-liste button:has-text("Freigabe beenden")');
  await page.waitForTimeout(500);
  const dlg = await page.textContent(".modal-box");
  pruefe(/Zurückholen kann nur/.test(dlg), "die Rückfrage sagt, dass man es nicht selbst rückgängig macht");

  await page.click('.modal-actions button:has-text("Beenden")');
  await page.waitForTimeout(1200);

  const uebrig = page.__db.checklist_shares;
  pruefe(uebrig.length === 1, "nur noch eine Freigabe (" + uebrig.length + ")");
  pruefe(uebrig[0]?.checklist_id === "c4", "und zwar die andere — c4");
  pruefe(page.__db.checklists.some(c => c.id === "c3"),
    "Andreas Checkliste selbst ist noch da");
  pruefe(!(await page.textContent(".cl-grid")).includes("Andreas Vorrat"),
    "aus meiner Übersicht ist sie weg");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Freigaben ganz ablehnen ──────────────────────────────────────────
console.log("\n=== Keine Freigaben annehmen ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click('.nav-item:has-text("Einstellungen")');
  await page.waitForTimeout(900);

  const zeile = await page.textContent(".settings-wrap, #app");
  pruefe(/Freigaben von anderen annehmen/.test(zeile), "der Schalter ist da");
  pruefe(/Bereits\s+geteilte Listen bleiben/.test(zeile.replace(/\s+/g, " ")),
    "und er sagt, dass bestehende Freigaben bleiben");

  const kasten = page.locator('.setting-row:has-text("Freigaben von anderen annehmen") input');
  pruefe(await kasten.isChecked(), "standardmässig an");
  await kasten.click();
  await page.waitForTimeout(800);
  pruefe(page.__db.profiles.find(p => p.id === "u1").accepts_shares === false,
    "aus — und im Profil vermerkt");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
