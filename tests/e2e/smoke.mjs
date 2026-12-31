import {chromium} from "playwright";
import {stubbe} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";
const CHROME = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await chromium.launch({executablePath: CHROME});

for (const [geraet, viewport] of [["Desktop", {width: 1280, height: 900}], ["Mobil", {width: 390, height: 844}]]) {
  console.log("\n=== " + geraet + " ===");
  const page = await browser.newPage({viewport});
  const jsFehler = [];
  page.on("pageerror", e => jsFehler.push(e.message));
  page.on("console", m => { if (m.type() === "error") jsFehler.push("console: " + m.text()); });

  await stubbe(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);

  pruefe(await page.isVisible("#shell"), "App ist angemeldet und zeigt den Rahmen");
  pruefe((await page.textContent("body")).includes("Test Person"), "Profilname geladen");

  // Navigation durch alle Ansichten
  for (const [knopf, erwartet] of [
    ["Dashboard", "Weitermachen"], ["Checklisten", "Checklisten"],
    ["Vorlagen", "Baupläne"], ["Reisen", "Reisen"], ["Einstellungen", "Konto"]
  ]) {
    const sel = geraet === "Desktop" ? `.nav-item:has-text("${knopf}")` : null;
    if (!sel) continue;
    await page.click(sel);
    await page.waitForTimeout(450);
    pruefe((await page.textContent("#content")).includes(erwartet), "Ansicht " + knopf + " erreichbar");
  }

  if (geraet === "Desktop") {
    // Checklisten-Ansicht im Detail
    await page.click('.nav-item:has-text("Checklisten")');
    await page.waitForTimeout(500);
    pruefe((await page.locator(".cl-card").count()) === 2, "beide Checklisten als Kachel");
    pruefe((await page.textContent(".cl-grid")).includes("Päckliste Südtirol"), "Titel wird angezeigt");

    // Detail öffnen
    await page.click('.cl-card:has-text("Päckliste Südtirol")');
    await page.waitForTimeout(600);
    pruefe(await page.isVisible("#detailPanel"), "Detailbereich öffnet");
    pruefe((await page.locator(".item-row").count()) === 4, "alle 4 Einträge geladen");
    pruefe((await page.textContent(".detail-progress")).includes("1 von 4"), "Fortschritt stimmt");
    pruefe((await page.textContent("#detailBody")).includes("KLEIDUNG") ||
           (await page.textContent("#detailBody")).includes("Kleidung"), "Kategorien da");

    // Abhaken
    const vorher = page.__db.checklist_items.find(i => i.id === "i2").is_checked;
    await page.locator('.item-row:has-text("Regenjacke") input[type=checkbox]').click();
    await page.waitForTimeout(500);
    pruefe(vorher === false && page.__db.checklist_items.find(i => i.id === "i2").is_checked === true,
      "Abhaken wird gespeichert");

    // PDF-Nachfrage
    await page.click('button:has-text("PDF Export")');
    await page.waitForTimeout(400);
    pruefe(await page.isVisible("#modalChoices"), "PDF-Nachfrage erscheint");
    pruefe((await page.locator(".choice-btn").count()) === 2, "zwei Möglichkeiten");
    await page.click("#modalOverlay .btn-ghost");
    await page.waitForTimeout(300);

    // Teilen
    await page.click('button:has-text("Teilen")');
    await page.waitForTimeout(400);
    pruefe(await page.isVisible("#sharePanel"), "Teilen-Bereich öffnet");
    pruefe((await page.locator("#sharePanel datalist").count()) === 0, "keine Vorschlagsliste mehr");
    pruefe((await page.textContent("#sharePanel")).includes("bereits ein Konto"), "Regel steht im Text");
  }

  pruefe(jsFehler.length === 0, "keine JS-Fehler" + (jsFehler.length ? ": " + jsFehler.slice(0, 3).join(" | ") : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
