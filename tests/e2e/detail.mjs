/* Zwei Fehler, die sich nur in der geöffneten Checkliste zeigen:
   - Einträge ohne Kategorie liessen sich nicht anlegen, weil der Block
     erst erschien, wenn dort schon etwas stand.
   - Die Emoji-Auswahl lag auf z-index 70 und damit unter der
     Detailansicht (100/101) — sie erschien hinter der Checkliste. */
import {devices} from "playwright";
import {starteBrowser} from "./browser.js";
import {stubbe, standardDaten} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await starteBrowser();

/* Die Kategorien der Beispieldaten haengen an "Päckliste Südtirol" (c1);
   "Wocheneinkauf" (c2) ist leer. Welche Liste geoeffnet wird, entscheidet
   also, ob es ueberhaupt Kategorien zu sehen gibt. */
async function oeffne(daten = standardDaten(), mobil = false, titel = "Päckliste Südtirol") {
  const ctx = await browser.newContext(mobil ? {...devices["Pixel 7"]}
                                             : {viewport: {width: 1280, height: 950}});
  const page = await ctx.newPage();
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page, daten);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click(mobil ? '#bottomNav button:has-text("Checklisten")'
                         : '.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(800);
  await page.click(`.cl-card:has-text("${titel}") .cl-body`);
  await page.waitForTimeout(1200);
  return page;
}

/* c1 behaelt seine zwei Kategorien, verliert aber den einzigen Eintrag,
   der ausserhalb davon liegt. Genau die Lage, in der frueher kein Weg
   mehr zu einem Eintrag ohne Kategorie fuehrte. */
function nurKategorien() {
  const d = standardDaten();
  d.checklist_items = d.checklist_items.filter(i => i.category_id);
  return d;
}

// ─── Einträge ohne Kategorie ──────────────────────────────────────────
console.log("=== Einträge ohne Kategorie lassen sich anlegen ===");
{
  const page = await oeffne(nurKategorien());
  const ohne = page.__db.checklist_items.filter(i => !i.category_id).length;
  pruefe(ohne === 0, "Ausgangslage: kein einziger Eintrag ohne Kategorie");

  const felder = await page.$$eval("#detailBody .item-add input",
    es => es.map(e => e.getAttribute("placeholder")));
  pruefe(felder.length >= 2, felder.length + " Eingabefelder — auch eines ausserhalb der Kategorien");
  pruefe(felder.some(f => /ohne Kategorie/i.test(f)),
    "eines sagt, dass es ohne Kategorie ablegt: " + felder.join(" | "));

  const erstes = page.locator("#detailBody .cat-block").first();
  await erstes.locator(".item-add input").fill("Briefmarken");
  await erstes.locator(".item-add input").press("Enter");
  await page.waitForTimeout(900);

  const neu = page.__db.checklist_items.find(i => i.title === "Briefmarken");
  pruefe(!!neu, "der Eintrag wird angelegt");
  pruefe(neu && !neu.category_id, "und zwar ohne Kategorie");
  pruefe(await page.isVisible('#detailBody .item-label:has-text("Briefmarken")'),
    "er erscheint sofort in der Liste");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Die Überschrift erscheint nur, wenn sie etwas unterscheidet ──────
console.log("\n=== Überschrift „Ohne Kategorie“ nur wenn nötig ===");
{
  const page = await oeffne(standardDaten(), false, "Wocheneinkauf");
  const koepfe = await page.$$eval("#detailBody .cat-header", es => es.length);
  pruefe(koepfe === 0, "ohne Kategorien keine Überschrift (" + koepfe + ")");
  pruefe(!(await page.textContent("#detailBody")).includes("Ohne Kategorie"),
    "das Wort steht nirgends im Weg");
  await page.close();
}
{
  const page = await oeffne(nurKategorien());
  pruefe((await page.textContent("#detailBody")).includes("Ohne Kategorie"),
    "sobald es Kategorien gibt, ist der Block benannt");
  await page.close();
}

// ─── Emoji-Auswahl liegt über der Checkliste ──────────────────────────
console.log("\n=== Emoji-Auswahl liegt vorn, nicht dahinter ===");
for (const mobil of [false, true]) {
  const page = await oeffne(standardDaten(), mobil, "Wocheneinkauf");
  await page.click(".sym-btn");
  await page.waitForTimeout(500);

  const lagen = await page.evaluate(() => {
    const z = s => {
      const e = document.querySelector(s);
      return e ? parseInt(getComputedStyle(e).zIndex, 10) || 0 : null;
    };
    return {auswahl: z(".sym-overlay"), overlay: z("#detailOverlay"), panel: z("#detailPanel")};
  });
  const wo = mobil ? "mobil" : "Desktop";
  pruefe(lagen.auswahl > lagen.panel && lagen.auswahl > lagen.overlay,
    wo + ": Auswahl " + lagen.auswahl + " liegt über Panel " + lagen.panel
       + " und Hintergrund " + lagen.overlay);

  /* Der Beweis, der zählt: was liegt an der Stelle wirklich zuoberst? */
  const obenauf = await page.evaluate(() => {
    const f = document.querySelector(".sym-fenster");
    const r = f.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!(el && el.closest(".sym-fenster"));
  });
  pruefe(obenauf, wo + ": ein Klick in die Mitte trifft die Auswahl, nicht die Checkliste");

  const sichtbar = await page.evaluate(() => {
    const r = document.querySelector(".sym-fenster").getBoundingClientRect();
    return r.width > 100 && r.height > 100 && r.top >= 0 && r.bottom <= innerHeight + 1;
  });
  pruefe(sichtbar, wo + ": sie steht vollständig im Bild");

  const vorher = page.__db.checklists.find(c => c.id === "c2").icon;
  await page.click(".sym-fenster button >> nth=1");
  await page.waitForTimeout(800);
  const nachher = page.__db.checklists.find(c => c.id === "c2").icon;
  pruefe(nachher !== vorher, wo + ": ein Symbol lässt sich wählen (" + vorher + " → " + nachher + ")");
  pruefe(page.__jsFehler.length === 0, wo + ": keine JS-Fehler"
    + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Symbolauswahl: zweisprachig und gegliedert ───────────────────────
console.log("\n=== Symbole suchen ===");
{
  const page = await oeffne(undefined, false);
  await page.click(".sym-btn");
  await page.waitForTimeout(700);

  const gruppen = await page.$$eval(".ip-gruppe", hs => hs.map(h => h.textContent.trim()));
  pruefe(gruppen.length >= 6, gruppen.length + " Gruppen statt einer Wand aus Zeichen");
  pruefe(gruppen.some(g => g.startsWith("Flaggen")), "darunter die Flaggen: " + gruppen.join(" · "));

  // Die vollständige Liste wird nachgeladen; die Zahl steht im Kopf
  const kopf = await page.textContent(".ip-zahl");
  pruefe(/1\d{3} Symbole/.test(kopf), "die Zahl der Symbole steht da: " + kopf.trim());

  const zahl = async () => (await page.$$(".ip-raster button")).length;
  pruefe(await zahl() > 150 && await zahl() < 800,
    "je Gruppe nur ein Anriss: " + (await zahl()) + " Schaltflächen, nicht 1900");
  pruefe((await page.$$(".ip-mehr")).length > 0, "und ein Weg zu den übrigen");

  await page.click('section:has(.ip-gruppe:text-matches("^Flaggen")) .ip-mehr');
  await page.waitForTimeout(250);
  pruefe(await zahl() > 400, "aufgeklappt sind es mehr: " + (await zahl()));

  for (const [wort, erwartet] of [["flug","✈️"], ["flight","✈️"],
                                  ["australien","🇦🇺"], ["australia","🇦🇺"],
                                  ["oesterreich","🇦🇹"],
                                  // die gemeldeten Lücken
                                  ["bosnien","🇧🇦"], ["mazedonien","🇲🇰"],
                                  ["kosovo","🇽🇰"], ["serbien","🇷🇸"],
                                  // Stamm und Vollform
                                  ["putzen","🧹"], ["kochen","🍳"],
                                  // und etwas, das es vorher gar nicht gab
                                  ["yoga","🧘"], ["saturn","🪐"]]) {
    await page.fill(".ip-suche", wort);
    await page.waitForTimeout(300);
    const treffer = await page.$$eval(".ip-raster button", bs => bs.map(b => b.textContent.trim()));
    pruefe(treffer.includes(erwartet),
      "„" + wort + "“ findet " + erwartet + " (" + treffer.slice(0,6).join("") + ")");
  }

  await page.fill(".ip-suche", "gibtsnicht");
  await page.waitForTimeout(300);
  pruefe((await page.textContent(".ip-leer")).includes("Deutsch und Englisch"),
    "und sagt bei null Treffern, dass beide Sprachen gehen");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
