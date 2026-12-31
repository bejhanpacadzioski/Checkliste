/* Wacht darüber, dass kein Bedienelement in der Standardgestalt des
   Browsers stehen bleibt. Genau das war beim Hamburger-Knopf und beim
   Suchfeld passiert: beide hatten keine einzige CSS-Regel und sahen
   darum aus wie aus einem Formular von 1998 — grauer Grund,
   abgeschrägter Rand, Arial. */
import {chromium} from "playwright";
import {stubbe} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await chromium.launch({executablePath: CHROME});
const page = await browser.newPage({viewport: {width: 1280, height: 950}});
page.__jsFehler = [];
page.on("pageerror", e => page.__jsFehler.push(e.message));
await stubbe(page);
await page.goto(BASIS + "/index.html");
await page.waitForTimeout(1500);

/* Sichtbare Bedienelemente, die noch so aussehen, wie der Browser sie
   von sich aus zeichnet. */
const rohe = () => page.evaluate(() => {
  const treffer = [];
  for (const el of document.querySelectorAll("button,input,select,textarea")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const c = getComputedStyle(el);
    const grund = [];
    if (!/Inter|inherit/i.test(c.fontFamily.split(",")[0])) grund.push("Systemschrift");
    if (/outset|inset/.test(c.borderTopStyle)) grund.push("3D-Rand");
    if (el.tagName !== "INPUT" && c.backgroundColor === "rgb(239, 239, 239)") grund.push("grauer Grund");
    if (grund.length) {
      const wo = (typeof el.className === "string" && el.className) ? "." + el.className.split(" ")[0] : el.tagName;
      treffer.push(wo + " (" + grund.join(", ") + ")");
    }
  }
  return [...new Set(treffer)];
});

console.log("=== Keine rohen Bedienelemente ===");
for (const [name, hin] of [
  ["Dashboard", async () => {}],
  ["Checklisten", async () => page.click('.nav-item:has-text("Checklisten")')],
  ["Checkliste offen", async () => page.click(".cl-card")],
  ["Vorlagen", async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(400);
                             await page.click('.nav-item:has-text("Vorlagen")'); }],
  ["Reisen", async () => page.click('.nav-item:has-text("Reisen")')],
  ["Einstellungen", async () => page.click('.nav-item:has-text("Einstellungen")')]
]) {
  await hin();
  await page.waitForTimeout(850);
  const t = await rohe();
  pruefe(t.length === 0, name + (t.length ? ": " + t.join(" | ") : ""));
}

console.log("\n=== Einzelne Stellen, die schon einmal falsch waren ===");
await page.click('.nav-item:has-text("Checklisten")');
await page.waitForTimeout(800);

const m = await page.evaluate(() => {
  const g = s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const c = getComputedStyle(e);
    return {radius: parseFloat(c.borderTopLeftRadius), randstil: c.borderTopStyle,
            unten: c.borderBottomStyle, grund: c.backgroundColor,
            breite: Math.round(e.getBoundingClientRect().width),
            hoehe: Math.round(e.getBoundingClientRect().height)};
  };
  return {suchzeile: g(".suchzeile"), tabs: g(".cl-tabs"),
          /* Am Desktop stehen mehrere Karten nebeneinander — verglichen
             wird darum mit dem Raster, nicht mit einer einzelnen Karte. */
          raster: Math.round(document.querySelector(".cl-grid").getBoundingClientRect().width)};
});

pruefe(m.suchzeile !== null, "das Suchfeld ist da");
pruefe(m.suchzeile && m.suchzeile.radius >= 8, "es hat runde Ecken (" + m.suchzeile?.radius + "px)");
pruefe(m.suchzeile && m.suchzeile.randstil === "solid", "und einen durchgehenden Rand, keinen abgeschrägten");
pruefe(m.suchzeile && m.suchzeile.hoehe >= 38, "es ist hoch genug zum Antippen (" + m.suchzeile?.hoehe + "px)");
pruefe(m.suchzeile && Math.abs(m.suchzeile.breite - m.raster) <= 2,
  "und bündig mit den Karten darunter (" + m.suchzeile?.breite + " / " + m.raster + ")");
pruefe(m.tabs && m.tabs.unten === "solid", "die Reiter stehen auf einer Linie");

const burger = await page.evaluate(() => {
  const e = document.querySelector("#topbar .burger");
  if (!e) return null;
  const c = getComputedStyle(e);
  return {radius: parseFloat(c.borderTopLeftRadius), stil: c.borderTopStyle, grund: c.backgroundColor};
});
/* Am Desktop ist die Kopfzeile ausgeblendet — dort nur die Regel prüfen. */
pruefe(burger !== null, "der Menüknopf existiert");
pruefe(burger && burger.radius >= 6, "er ist rund wie die übrigen Symbolknöpfe (" + burger?.radius + "px)");
pruefe(burger && burger.stil === "solid", "und hat keinen abgeschrägten Rand");

console.log("\n=== Karten-Menü ===");
await page.click(".cl-card:first-child .menu-knopf");
await page.waitForTimeout(350);
const punkte = await page.$$eval(".menu-liste button", bs => bs.map(b => b.textContent.trim()));
pruefe(punkte.length === 4, "vier Befehle im Menü: " + punkte.join(", "));
const verdeckt = await page.evaluate(() => [...document.querySelectorAll(".menu-liste button")]
  .filter(b => { const r = b.getBoundingClientRect();
                 const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                 return !(b === o || b.contains(o)); }).length);
pruefe(verdeckt === 0, "kein Befehl wird von der nächsten Karte verdeckt");
const rot = await page.evaluate(() => getComputedStyle(document.querySelector(".menu-liste .gefahr")).color);
pruefe(/^rgb\(2[0-9]{2}, /.test(rot), "Löschen ist das einzige rote Element (" + rot + ")");

await page.keyboard.press("Escape");
await page.waitForTimeout(300);
pruefe(!(await page.isVisible(".menu-liste")), "Escape schliesst das Menü");

pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));

// ─── Der Symbolknopf im Detail ────────────────────────────────────────
console.log("\n=== Symbolknopf lügt nicht über seine Funktion ===");
{
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(900);
  await page.click('.cl-card:has-text("Wocheneinkauf") .cl-body');
  await page.waitForTimeout(1100);

  const knopf = await page.$(".sym-btn");
  pruefe(!!knopf, "der Symbolknopf ist da");

  const t = (await page.textContent(".sym-btn")).trim();
  pruefe(!t.includes("+") && !t.includes("＋"),
    "er zeigt kein Plus mehr" + (t ? " (zeigt: " + t + ")" : " (zeigt ein Bild)"));
  pruefe(await page.isVisible(".sym-btn svg"), "sondern eine Zeichnung");

  const st = await page.$eval(".sym-btn", e => {
    const c = getComputedStyle(e);
    return {rand: c.borderTopColor, deckkraft: c.opacity, label: e.getAttribute("aria-label")};
  });
  pruefe(/rgba\(0, 0, 0, 0\)|transparent/.test(st.rand),
    "ohne Rahmen, der nach Aktionsknopf aussieht (" + st.rand + ")");
  pruefe(parseFloat(st.deckkraft) < 1, "zurückgenommen (" + st.deckkraft + ")");
  pruefe(st.label === "Symbol wählen", "und benennt sich richtig: " + st.label);

  await page.click(".sym-btn");
  await page.waitForTimeout(500);
  pruefe(await page.isVisible(".sym-fenster"), "ein Klick öffnet die Symbolauswahl");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
