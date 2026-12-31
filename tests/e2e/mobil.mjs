/* Was nur am Handy auffällt: das Scrollen in einer Checkliste und die
   Startseite, von der aus abgehakt wird. Beides war einmal kaputt —
   das Scrollen, weil die CSS-Regel auf einen Klassennamen zeigte, den
   es in der Vorlage nicht gibt. */
import {devices} from "playwright";
import {starteBrowser} from "./browser.js";
import {stubbe, standardDaten} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await starteBrowser();

async function handy(daten) {
  const ctx = await browser.newContext({...devices["Pixel 7"]});
  const page = await ctx.newPage();
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page, daten);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1500);
  return page;
}

// ─── Scrollen in der Checkliste ───────────────────────────────────────
console.log("=== Scrollen in der Checkliste ===");
{
  const d = standardDaten();
  for (let i = 1; i <= 40; i++) {
    d.checklist_items.push({id: "lang" + i, category_id: "k1", checklist_id: null,
      title: "Eintrag Nummer " + i, is_checked: false, sort_order: 100 + i});
  }
  const page = await handy(d);
  await page.click('#bottomNav button:has-text("Checklisten")');
  await page.waitForTimeout(900);
  await page.click(".cl-card");
  await page.waitForTimeout(1300);

  const m = await page.evaluate(() => {
    const body = document.querySelector("#detailBody");
    const cs = getComputedStyle(body);
    return {inhalt: body.scrollHeight, sichtbar: body.clientHeight,
            overflowY: cs.overflowY, minHeight: cs.minHeight};
  });
  pruefe(m.inhalt > m.sichtbar, "die Liste ist länger als das Fenster (" + m.inhalt + " > " + m.sichtbar + ")");
  pruefe(m.overflowY === "auto", "der Bereich darf scrollen");
  /* min-height:auto ist genau der Fehler, der das Scrollen tötet:
     das Flex-Element schrumpft dann nie unter seinen Inhalt. */
  pruefe(m.minHeight === "0px", "min-height ist 0 und nicht auto");

  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => document.querySelector("#detailBody").scrollTop);
  pruefe(st > 0, "Wischen scrollt tatsächlich (scrollTop " + st + ")");

  const unten = await page.evaluate(() => {
    const el = document.querySelector("#detailBody");
    el.scrollTop = el.scrollHeight;
    const letzter = [...document.querySelectorAll(".item-label")].pop();
    const r = letzter.getBoundingClientRect();
    const p = document.querySelector("#detailPanel").getBoundingClientRect();
    return r.bottom <= p.bottom + 1;
  });
  pruefe(unten, "der letzte Eintrag ist erreichbar");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.context().close();
}

// ─── Startseite ───────────────────────────────────────────────────────
console.log("\n=== Startseite ===");
{
  const d = standardDaten();
  d.checklists.push({id: "c3", title: "Umzug", description: "", owner_id: "u1",
    organization_id: "o1", archived: false, deleted_at: null, icon: "📦",
    created_at: "2026-12-20T10:00:00Z"});
  ["Kartons besorgen", "Strom ummelden", "Nachsendeauftrag"].forEach((t, i) =>
    d.checklist_items.push({id: "um" + i, category_id: null, checklist_id: "c3",
      title: t, is_checked: false, sort_order: 10 * (i + 1)}));
  ["Brot", "Milch"].forEach((t, i) =>
    d.checklist_items.push({id: "ek" + i, category_id: null, checklist_id: "c2",
      title: t, is_checked: false, sort_order: 10 * (i + 1)}));

  const page = await handy(d);

  const zeilen = await page.evaluate(() => [...document.querySelectorAll(".eintrag")]
    .map(e => e.querySelector(".e-liste").textContent.trim()));
  pruefe(zeilen.length === 6, "sechs Einträge auf einen Blick, nicht alle (" + zeilen.length + ")");
  pruefe(new Set(zeilen).size >= 3,
    "die Einträge stammen aus mehreren Listen: " + [...new Set(zeilen)].join(" / "));
  /* Reihum heisst: die ersten drei kommen aus drei verschiedenen Listen. */
  pruefe(new Set(zeilen.slice(0, 3)).size === 3, "reihum statt eine Liste am Stück");

  const vorher = Number(await page.textContent(".ab-zahl"));
  const erster = await page.textContent(".eintrag:first-child .e-titel");
  await page.click(".eintrag:first-child .haken");
  await page.waitForTimeout(1000);
  const nachher = Number(await page.textContent(".ab-zahl"));
  pruefe(nachher === vorher - 1, "Abhaken senkt den Zähler (" + vorher + " → " + nachher + ")");
  pruefe((await page.textContent("#toast")).includes(erster.trim()),
    "und bestätigt den Eintrag namentlich");
  const weg = await page.evaluate(t => ![...document.querySelectorAll(".e-titel")]
    .some(e => e.textContent.trim() === t), erster.trim());
  pruefe(weg, "der erledigte Eintrag verschwindet aus „Als Nächstes“");

  const kopf = (await page.textContent(".hd-sub")).replace(/\s+/g, " ");
  pruefe(/Noch \d+ Einträge offen/.test(kopf), "die Kopfzeile zählt mit: " + kopf.trim());

  /* Der Knopf darf nicht unter dem Fortschrittsbalken kleben: am Handy
     steht erst der Stand, dann die Handlung. */
  const reihenfolge = await page.evaluate(() => {
    const b = document.querySelector(".hd .balken").getBoundingClientRect();
    const k = document.querySelector(".hd-neu").getBoundingClientRect();
    return b.bottom <= k.top;
  });
  pruefe(reihenfolge, "Balken steht über dem Knopf");

  pruefe(await page.isVisible(".kachel"), "die Listenübersicht ist da");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.context().close();
}

// ─── Desktop-Breite auf einem Telefon ────────────────────────────────
/* Nach der Rückkehr von der Google-Anmeldung zeichnet Android die Seite
   zeitweise in Desktop-Breite. Die Gestalt darf davon nicht abhängen. */
console.log("\n=== Telefon, dem der Browser Desktop-Breite gibt ===");
{
  const ctx = await browser.newContext({...devices["Pixel 7"], viewport: {width: 980, height: 1800}});
  const page = await ctx.newPage();
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);

  const r = await page.evaluate(() => ({
    breite: innerWidth,
    untenNav: getComputedStyle(document.querySelector("#bottomNav")).display,
    seitenleiste: getComputedStyle(document.querySelector("#sidebar")).position
  }));
  pruefe(r.breite > 768, "die Seite wird " + r.breite + "px breit gezeichnet, also über der Umschaltgrenze");
  pruefe(r.untenNav !== "none", "die untere Leiste ist trotzdem da");
  pruefe(r.seitenleiste === "fixed", "und die Seitenleiste bleibt ausgeblendet");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await ctx.close();
}

// ─── Ein echter Desktop bleibt ein Desktop ───────────────────────────
console.log("\n=== Echter Desktop bleibt unberührt ===");
{
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, hasTouch: false, isMobile: false});
  const page = await ctx.newPage();
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  const r = await page.evaluate(() => ({
    untenNav: getComputedStyle(document.querySelector("#bottomNav")).display,
    seitenleiste: getComputedStyle(document.querySelector("#sidebar")).position
  }));
  pruefe(r.untenNav === "none", "keine untere Leiste");
  pruefe(r.seitenleiste !== "fixed", "die Seitenleiste steht fest im Fenster");
  await ctx.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
