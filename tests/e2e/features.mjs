import {chromium} from "playwright";
import {stubbe} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await chromium.launch({executablePath: CHROME});
const page = await browser.newPage({viewport: {width: 1280, height: 900}});
const jsFehler = [];
page.on("pageerror", e => jsFehler.push(e.message));

await stubbe(page);
await page.goto(BASIS + "/index.html");
await page.waitForTimeout(1400);
await page.click('.nav-item:has-text("Checklisten")');
await page.waitForTimeout(500);

console.log("=== Archiv ===");
pruefe(await page.isVisible('button:has-text("Archiv anzeigen")'), "Archiv ist erreichbar");
// Archivieren
await page.hover('.cl-card:has-text("Wocheneinkauf")');
await page.click('.cl-card:has-text("Wocheneinkauf") .menu-knopf');
await page.waitForTimeout(250);
await page.click('.cl-card:has-text("Wocheneinkauf") .menu-liste button:has-text("Archivieren")');
await page.waitForTimeout(350);
await page.click('#modalOverlay .btn-primary');
await page.waitForTimeout(700);
const c2 = page.__db.checklists.find(c => c.id === "c2");
pruefe(c2.archived === true && c2.deleted_at != null, "Archivieren setzt archived und deleted_at");
pruefe((await page.locator(".cl-grid .cl-card").count()) === 1, "archivierte Liste verschwindet aus der Übersicht");

await page.click('button:has-text("Archiv anzeigen")');
await page.waitForTimeout(600);
pruefe((await page.textContent(".archiv")).includes("Wocheneinkauf"), "archivierte Liste steht im Archiv");
await page.click('.archiv button:has-text("Wiederherstellen")');
await page.waitForTimeout(700);
pruefe(page.__db.checklists.find(c => c.id === "c2").deleted_at === null, "Wiederherstellen nimmt beides zurück");

console.log("\n=== Duplizieren ===");
const vorher = page.__db.checklists.length;
await page.hover('.cl-card:has-text("Päckliste Südtirol")');
await page.click('.cl-card:has-text("Päckliste Südtirol") .menu-knopf');
await page.waitForTimeout(250);
await page.click('.cl-card:has-text("Päckliste Südtirol") .menu-liste button:has-text("Duplizieren")');
await page.waitForTimeout(400);
const vorschlag = await page.inputValue("#modalOverlay input");
pruefe(vorschlag === "Päckliste Südtirol Kopie", "Name wird vorgeschlagen: " + vorschlag);
await page.click("#modalOverlay .btn-primary");
await page.waitForTimeout(1200);
pruefe(page.__db.checklists.length === vorher + 1, "Kopie wurde angelegt");
const kopieItems = page.__db.checklist_items.filter(i => String(i.title).includes("Wanderschuhe"));
pruefe(kopieItems.length === 2, "Einträge mitkopiert");
pruefe(kopieItems.every(i => i.id === "i1" || i.is_checked === false), "Haken in der Kopie zurückgesetzt");

console.log("\n=== Als Vorlage ===");
const tplVorher = page.__db.templates.length;
await page.hover('.cl-card:has-text("Päckliste Südtirol")');
await page.click('.cl-card:has-text("Päckliste Südtirol") .menu-knopf');
await page.waitForTimeout(250);
await page.click('.cl-card:has-text("Päckliste Südtirol") .menu-liste button:has-text("Als Vorlage")');
await page.waitForTimeout(400);
await page.click("#modalOverlay .btn-primary");
await page.waitForTimeout(1200);
pruefe(page.__db.templates.length === tplVorher + 1, "Vorlage angelegt");
pruefe(page.__db.template_categories.some(c => c.title === "Weitere Punkte"),
  "Einträge ohne Kategorie bekommen eine eigene");

console.log("\n=== Reihenfolge per Ziehen ===");
await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-title');
await page.waitForTimeout(800);
const reihe = () => page.locator('[data-liste] .item-row .item-label').allTextContents();
const vorZiehen = await reihe();
const griffe = page.locator('[data-liste] .item-row .griff');
// Innerhalb einer Kategorie ziehen: "Regenjacke" (k1, Position 2) nach oben.
// Über Kategoriegrenzen hinweg ist bewusst nicht vorgesehen.
const von = await griffe.nth(2).boundingBox();
const nach = await griffe.nth(1).boundingBox();
if (von && nach) {
  await page.mouse.move(von.x + 5, von.y + 5);
  await page.mouse.down();
  await page.mouse.move(nach.x + 5, nach.y - 6, {steps: 8});
  await page.mouse.up();
  await page.waitForTimeout(800);
}
const nachZiehen = await reihe();
pruefe(JSON.stringify(vorZiehen) !== JSON.stringify(nachZiehen),
  "Reihenfolge geändert: " + JSON.stringify(vorZiehen) + " -> " + JSON.stringify(nachZiehen));
const patches = page.__calls.filter(c => c.method === "PATCH" && c.pfad.includes("checklist_items"));
pruefe(patches.some(p => p.body && "sort_order" in p.body), "neue Reihenfolge wird gespeichert");

pruefe(jsFehler.length === 0, "keine JS-Fehler" + (jsFehler.length ? ": " + jsFehler.slice(0, 2).join(" | ") : ""));

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
