/* Der Zurück-Knopf.

   Vorher benutzte die App history.replaceState statt pushState und
   hörte auf kein popstate. Es entstand also nie ein Schritt, zu dem man
   hätte zurückgehen können: wer eine Checkliste öffnete und dann zurück
   drückte, verliess die App.

   Die heikelste Stelle ist nicht das Öffnen, sondern das Schliessen.
   Wer einen Dialog mit einem Knopf schliesst, darf keinen Eintrag
   erzeugen — sonst stünde im Verlauf „Dialog offen, Dialog zu“, und
   der Zurück-Knopf machte den eben geschlossenen Dialog wieder auf. */
import {devices} from "playwright";
import {starteBrowser} from "./browser.js";
import {stubbe, standardDaten} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await starteBrowser();

async function neueSeite(mobil = false) {
  const ctx = await browser.newContext(mobil ? {...devices["Pixel 7"]}
                                             : {viewport: {width: 1280, height: 950}});
  const page = await ctx.newPage();
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page, standardDaten());
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  return page;
}

const zurueck = async page => { await page.goBack(); await page.waitForTimeout(600); };
const aktiv = async (page, name) => (await page.$$('.nav-item.active:has-text("' + name + '")')).length === 1;

// ─── Ansichten ────────────────────────────────────────────────────────
console.log("=== Zurück zwischen Ansichten ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(500);
  await page.click('.nav-item:has-text("Vorlagen")');
  await page.waitForTimeout(500);
  pruefe(await aktiv(page, "Vorlagen"), "Vorlagen sind offen");

  await zurueck(page);
  pruefe(await aktiv(page, "Checklisten"), "zurück führt zu den Checklisten");

  await zurueck(page);
  pruefe(await aktiv(page, "Dashboard"), "und noch einmal zurück zum Dashboard");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Das Detailfenster ────────────────────────────────────────────────
console.log("\n=== Zurück schliesst die Checkliste ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(600);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-body');
  await page.waitForTimeout(1000);
  pruefe(await page.isVisible("#detailOverlay.open"), "die Checkliste ist offen");

  await zurueck(page);
  pruefe(!(await page.isVisible("#detailOverlay.open")), "zurück schliesst sie");
  pruefe(await aktiv(page, "Checklisten"),
    "und lässt einen in der Übersicht, nicht ausserhalb der App");
  pruefe((await page.$$(".cl-card")).length > 0, "die Karten sind noch da");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Mit dem Knopf schliessen darf nichts hinterlassen ────────────────
console.log("\n=== Schliessen hinterlässt keinen toten Schritt ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(600);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-body');
  await page.waitForTimeout(1000);

  // Diesmal nicht über den Zurück-Knopf, sondern über Escape
  await page.keyboard.press("Escape");
  await page.waitForTimeout(700);
  pruefe(!(await page.isVisible("#detailOverlay.open")), "Escape schliesst die Checkliste");

  await zurueck(page);
  pruefe(!(await page.isVisible("#detailOverlay.open")),
    "zurück öffnet sie NICHT wieder — sonst käme man nie weg");
  pruefe(await aktiv(page, "Dashboard"), "sondern führt eine Ansicht zurück");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Dialoge ──────────────────────────────────────────────────────────
/* Der Eintrag „In den Papierkorb“ fragt übrigens nicht, sondern
   verschiebt sofort und bietet „Rückgängig“ an. Deshalb hier ein
   Dialog, der wirklich auf eine Antwort wartet. */
console.log("\n=== Zurück bricht einen Dialog ab ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(600);
  const vorher = (await page.$$(".cl-card")).length;

  await page.click('button:has(span:text-is("Neu"))');
  await page.waitForTimeout(450);
  pruefe(await page.isVisible(".modal-box"), "der Dialog steht offen");

  await zurueck(page);
  pruefe(!(await page.isVisible(".modal-box")), "zurück schliesst ihn");
  pruefe((await page.$$(".cl-card")).length === vorher,
    "und gilt als Abbruch — es wurde nichts angelegt");
  pruefe(await aktiv(page, "Checklisten"), "die Ansicht bleibt, wo sie war");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Ein Dialog über dem Detailfenster ────────────────────────────────
/* Der Fall, auf den es bei der Staffelung ankommt: zurück darf nur die
   oberste Ebene abräumen, nicht gleich zwei. */
console.log("\n=== Zurück räumt nur die oberste Ebene ab ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(600);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-body');
  await page.waitForTimeout(1000);
  await page.click('#detailOverlay button:has-text("Kategorie")');
  await page.waitForTimeout(450);
  pruefe(await page.isVisible(".modal-box"), "der Dialog liegt über der Checkliste");

  await zurueck(page);
  pruefe(!(await page.isVisible(".modal-box")), "zurück schliesst den Dialog");
  pruefe(await page.isVisible("#detailOverlay.open"),
    "die Checkliste bleibt offen — nicht beide Ebenen auf einmal");

  await zurueck(page);
  pruefe(!(await page.isVisible("#detailOverlay.open")),
    "erst der nächste Druck schliesst die Checkliste");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Auf dem Telefon ──────────────────────────────────────────────────
console.log("\n=== Zurück auf dem Telefon ===");
{
  const page = await neueSeite(true);
  await page.click('#bottomNav button:has-text("Checklisten")');
  await page.waitForTimeout(600);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-body');
  await page.waitForTimeout(1000);
  pruefe(await page.isVisible("#detailOverlay.open"), "die Checkliste ist offen");

  await zurueck(page);
  pruefe(!(await page.isVisible("#detailOverlay.open")), "zurück schliesst sie auch hier");
  pruefe(await page.isVisible("#bottomNav"), "die untere Leiste ist wieder da");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
