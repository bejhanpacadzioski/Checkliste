/* Löschen muss umkehrbar sein. Fünf Listen gingen an einem Nachmittag
   unwiderruflich verloren, obwohl die App jedes Mal nachgefragt hatte —
   ein Dialog, den man gewohnheitsmässig wegklickt, schützt nicht. */
import {chromium} from "playwright";
import {stubbe} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await chromium.launch({executablePath: CHROME});

async function neueSeite() {
  const page = await browser.newPage({viewport: {width: 1280, height: 1000}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(900);
  return page;
}

async function menu(page, titel, befehl) {
  await page.click(`.cl-card:has-text("${titel}") .menu-knopf`);
  await page.waitForTimeout(250);
  await page.click(`.cl-card:has-text("${titel}") .menu-liste button:has-text("${befehl}")`);
  await page.waitForTimeout(400);
  /* Archivieren fragt nach; in den Papierkorb legen nicht mehr. */
  if (await page.isVisible(".modal-box")) {
    await page.click(".modal-box .btn-primary");
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(600);
}

// ─── Löschen landet im Papierkorb ─────────────────────────────────────
console.log("=== Löschen landet im Papierkorb ===");
{
  const page = await neueSeite();
  const vorher = await page.locator(".cl-card").count();
  const vorherKats = page.__db.checklist_categories.length;
  const vorherEintraege = page.__db.checklist_items.length;

  await menu(page, "Wocheneinkauf", "In den Papierkorb");
  pruefe(await page.locator(".cl-card").count() === vorher - 1, "die Liste verschwindet aus der Übersicht");

  /* Entscheidend: die Zeile darf nicht weg sein, nur markiert. */
  const satz = page.__db.checklists.find(c => c.title === "Wocheneinkauf");
  pruefe(!!satz, "die Checkliste steht noch in der Datenbank");
  pruefe(satz && satz.deleted_at != null, "sie trägt ein deleted_at");
  pruefe(satz && satz.archived === false, "archived bleibt false — Papierkorb, nicht Archiv");
  /* Der Papierkorb darf nichts anfassen ausser dem Merker — sonst
     wäre das Zurückholen eine leere Hülle. */
  const kats = page.__db.checklist_categories.length;
  const eintraege = page.__db.checklist_items.length;
  pruefe(kats === vorherKats && eintraege === vorherEintraege,
    "Kategorien (" + kats + ") und Einträge (" + eintraege + ") bleiben unangetastet");

  pruefe((await page.textContent("#toast")).includes("Papierkorb"), "der Hinweis nennt den Papierkorb");
  pruefe(await page.isVisible('#toast button'), "und bietet Rückgängig an");
  await page.close();
}

// ─── Rückgängig direkt aus dem Hinweis ────────────────────────────────
console.log("\n=== Rückgängig ===");
{
  const page = await neueSeite();
  const vorher = await page.locator(".cl-card").count();
  await menu(page, "Wocheneinkauf", "In den Papierkorb");
  await page.click('#toast button');
  await page.waitForTimeout(1100);
  pruefe(await page.locator(".cl-card").count() === vorher, "die Liste ist wieder da");
  const satz = page.__db.checklists.find(c => c.title === "Wocheneinkauf");
  pruefe(satz && satz.deleted_at == null, "deleted_at ist wieder leer");
  await page.close();
}

// ─── Der Papierkorb-Bereich ───────────────────────────────────────────
console.log("\n=== Der Papierkorb-Bereich ===");
{
  const page = await neueSeite();
  await menu(page, "Wocheneinkauf", "In den Papierkorb");
  await page.click('.archiv button:has-text("Papierkorb")');
  await page.waitForTimeout(1000);

  const text = await page.textContent(".archiv:has-text('Papierkorb')");
  pruefe(text.includes("Wocheneinkauf"), "die gelöschte Liste steht im Papierkorb");
  pruefe(await page.isVisible('button:has-text("Zurückholen")'), "mit einem Weg zurück");

  await page.click('button:has-text("Zurückholen")');
  await page.waitForTimeout(1100);
  const satz = page.__db.checklists.find(c => c.title === "Wocheneinkauf");
  pruefe(satz && satz.deleted_at == null, "Zurückholen stellt sie wieder her");
  pruefe((await page.textContent("#toast")).includes("zurück"), "und sagt es");
  await page.close();
}

// ─── Endgültig löschen bleibt möglich, aber nur im Papierkorb ─────────
console.log("\n=== Endgültig löschen ===");
{
  const page = await neueSeite();
  await menu(page, "Wocheneinkauf", "In den Papierkorb");
  await page.click('.archiv button:has-text("Papierkorb")');
  await page.waitForTimeout(1000);

  const befehle = await page.$$eval(".cl-card .cl-actions button", bs => bs.map(b => b.textContent.trim()));
  pruefe(befehle.includes("Endgültig löschen"), "im Papierkorb gibt es den endgültigen Weg: " + befehle.join(", "));

  await page.click('.cl-card button:has-text("Endgültig löschen")');
  await page.waitForTimeout(400);
  pruefe(await page.isVisible(".modal-box"), "und der fragt nach");
  pruefe((await page.textContent(".modal-box")).includes("nicht rückgängig"),
    "mit dem Hinweis, dass es diesmal endgültig ist");

  await page.click(".modal-box .btn-danger");
  await page.waitForTimeout(1200);
  pruefe(!page.__db.checklists.some(c => c.title === "Wocheneinkauf"),
    "erst jetzt ist die Zeile wirklich weg");
  pruefe(!page.__db.checklist_items.some(i => i.checklist_id === "c2"),
    "samt ihrer Einträge");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Das Archiv bleibt davon unberührt ────────────────────────────────
console.log("\n=== Archiv und Papierkorb bleiben getrennt ===");
{
  const page = await neueSeite();
  await menu(page, "Wocheneinkauf", "Archivieren");
  await menu(page, "Päckliste Südtirol", "In den Papierkorb");

  await page.click('.archiv button:has-text("Archiv anzeigen")');
  await page.waitForTimeout(1000);
  const archiv = await page.textContent(".archiv");
  pruefe(archiv.includes("Wocheneinkauf"), "das Archivierte steht im Archiv");
  pruefe(!/Archiv[\s\S]*?Päckliste Südtirol/.test(
    await page.$eval(".archiv", e => e.textContent)), "das Gelöschte nicht");

  await page.click('.archiv button:has-text("Papierkorb")');
  await page.waitForTimeout(1000);
  const alle = await page.$$eval(".archiv", es => es.map(e => e.textContent));
  const korb = alle.find(t => t.includes("Papierkorb"));
  pruefe(korb.includes("Päckliste Südtirol"), "das Gelöschte steht im Papierkorb");
  pruefe(!korb.includes("Wocheneinkauf"), "das Archivierte nicht");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
