/* Die Bereiche, die beim Umbau zuletzt dazugekommen sind: Onboarding,
   Import, Vorlagen-Editor, Reisen und Benutzerverwaltung. */
import {starteBrowser} from "./browser.js";
import {stubbe, standardDaten} from "./stub.js";

const BASIS = process.env.BASIS_URL || "http://localhost:8899";

let fehler = 0;
const pruefe = (ok, txt) => { console.log((ok ? "  PASS  " : "  FEHL  ") + txt); if (!ok) fehler++; };

const browser = await starteBrowser();

async function neueSeite(anpassen) {
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page);
  anpassen?.(page);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1400);
  return page;
}

// ─── Onboarding ───────────────────────────────────────────────────────
console.log("=== Onboarding ===");
{
  const page = await neueSeite(p => {
    p.__db.profiles[0].onboarded_at = null;          // noch nicht abgeschlossen
    p.__db.checklists.length = 0;                    // und noch keine Liste
  });
  const txt = await page.textContent("#content");
  pruefe(txt.includes("Willkommen"), "Begrüssung erscheint");
  pruefe(txt.includes("Test"), "Vorname wird verwendet");
  pruefe((await page.locator(".ob-card").count()) === 5, "vier Startlisten plus leere Liste");

  await page.click('.ob-card:has-text("Wandern")');
  await page.waitForTimeout(1500);
  const neu = page.__db.checklists.find(c => c.title === "Wandern");
  pruefe(!!neu, "Checkliste aus der Startliste angelegt");
  pruefe(page.__db.checklist_categories.filter(k => k.checklist_id === neu?.id).length === 2,
    "zwei Kategorien angelegt");
  pruefe(page.__db.profiles[0].onboarded_at != null, "Abschluss wird im Profil vermerkt");
  pruefe(await page.isVisible("#detailPanel"), "neue Liste wird gleich geöffnet");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Import ───────────────────────────────────────────────────────────
console.log("\n=== Import ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(400);
  await page.click('button:has-text("Importieren")');
  await page.waitForTimeout(300);
  pruefe(await page.isVisible(".imp"), "Importfenster öffnet");
  pruefe(await page.isVisible(".imp-zone"), "Ablegefläche für Dateien ist der erste Weg");

  // Die Quelle liegt jetzt hinter Reitern
  await page.click('.imp-tabs button:has-text("Webseite")');
  await page.waitForTimeout(150);
  await page.fill('.imp input[type=url]', "https://beispiel.ch/packliste");
  await page.click('.imp button:has-text("Lesen")');
  await page.waitForTimeout(800);
  const v = await page.textContent(".imp-vorschau");
  pruefe(v.includes("Regenhose") && v.includes("Reisepass"), "Vorschau zeigt die erkannten Einträge");
  pruefe((await page.inputValue(".imp-titel")) === "Packliste Island", "Titel übernommen");
  pruefe((await page.textContent(".imp-msg")).includes("3 Einträge erkannt"),
    "die Meldung nennt die Zahl der Einträge");
  pruefe((await page.textContent(".imp-symbol")).trim() === "🇮🇸",
    "Symbol aus dem Titel geraten (Island)");

  // Die Vorschau lässt sich bearbeiten
  await page.click('.imp-eintrag:has-text("Wollsocken") .imp-weg');
  await page.waitForTimeout(150);
  pruefe(!(await page.textContent(".imp-vorschau")).includes("Wollsocken"),
    "ein Eintrag lässt sich vor dem Übernehmen streichen");
  pruefe((await page.textContent(".imp-fuss")).includes("2 Einträgen"),
    "die Schaltfläche nennt die verbliebene Zahl");

  const vorher = page.__db.checklists.length;
  await page.click('.imp button:has-text("anlegen")');
  await page.waitForTimeout(1500);
  pruefe(page.__db.checklists.length === vorher + 1, "Checkliste aus dem Import angelegt");
  pruefe(page.__db.checklist_items.some(i => i.title === "Regenhose"), "Einträge übernommen");
  pruefe(!page.__db.checklist_items.some(i => i.title === "Wollsocken"),
    "der gestrichene Eintrag wurde nicht angelegt");
  pruefe(page.__db.checklist_items.some(i => i.title === "Reisepass" && i.category_id === null),
    "Einträge ohne Kategorie bleiben ohne Kategorie");
  pruefe(page.__db.checklists.at(-1).icon === "🇮🇸", "das geratene Symbol wurde gespeichert");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Import ohne Ergebnis ─────────────────────────────────────────────
/* Der Fehler, wegen dessen der PDF-Import „nicht funktioniert“ aussah:
   die Auswertung lieferte nichts, und die Oberfläche sagte trotzdem
   „Vorschau erstellt — bitte prüfen“. */
console.log("\n=== Import ohne Ergebnis ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(400);
  await page.click('button:has-text("Importieren")');
  await page.waitForTimeout(300);

  await page.click('.imp-tabs button:has-text("Text")');
  await page.waitForTimeout(150);
  pruefe(await page.isVisible(".imp-text"), "Text lässt sich einfügen");
  await page.fill(".imp-text", "nichts");
  await page.click('.imp button:has-text("Auswerten")');
  await page.waitForTimeout(800);

  const msg = await page.textContent(".imp-msg");
  pruefe(msg.includes("kein einziger Listeneintrag"), "ein leeres Ergebnis wird als solches benannt");
  pruefe(await page.isVisible(".imp-msg.fehler"), "und als Fehler gekennzeichnet");
  pruefe((await page.textContent(".imp-hinweis")).includes("Fliesstext"),
    "der Grund der Auswertung wird durchgereicht");
  pruefe((await page.textContent(".imp-fuss")).includes("Leere Checkliste anlegen"),
    "man darf trotzdem leer anlegen");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Vorlagen-Editor ──────────────────────────────────────────────────
console.log("\n=== Vorlagen-Editor ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Vorlagen")');
  await page.waitForTimeout(600);
  pruefe(await page.isVisible('.tpl-card:has-text("Wochenende") button:has-text("Bearbeiten")'),
    "eigene Vorlage lässt sich bearbeiten");
  pruefe(!(await page.isVisible('.tpl-card:has-text("Camping") button:has-text("Bearbeiten")')),
    "mitgelieferte Vorlage nicht");

  await page.click('.tpl-card:has-text("Wochenende") button:has-text("Bearbeiten")');
  await page.waitForTimeout(600);
  pruefe((await page.textContent(".editor")).includes("Zahnbürste"), "Einträge werden geladen");

  await page.fill('.ed-neu input', "Ladegerät");
  await page.press('.ed-neu input', "Enter");
  await page.waitForTimeout(700);
  pruefe(page.__db.template_items.some(i => i.title === "Ladegerät"), "Eintrag hinzugefügt");

  await page.click('.ed-zeile:has-text("Zahnbürste") .icon-btn');
  await page.waitForTimeout(700);
  pruefe(!page.__db.template_items.some(i => i.title === "Zahnbürste"), "Eintrag gelöscht");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Reisen ───────────────────────────────────────────────────────────
console.log("\n=== Reisen ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Reisen")');
  await page.waitForTimeout(600);
  await page.click('.cl-card:has-text("Südtirol im Mai")');
  await page.waitForTimeout(700);

  const t = await page.textContent(".reise");
  pruefe(t.includes("Hotel Adler"), "Angebot wird mit Namen angezeigt");   // Feld heisst name, nicht title
  pruefe(t.includes("Unterkunft") && t.includes("Hinflug"), "nach Kategorie gruppiert");
  pruefe(t.includes("180") && t.includes("CHF"), "gebuchte Summe wird ausgewiesen");

  await page.click('.kat:has-text("Unterkunft") button:has-text("+ hinzufügen")');
  await page.waitForTimeout(400);
  await page.fill('.tf input[required]', "Pension Edelweiss");
  await page.fill('.tf input[type=number]', "450");
  await page.click('.tf button[type=submit]');
  await page.waitForTimeout(1000);
  const neu = page.__db.trip_items.find(p => p.name === "Pension Edelweiss");
  pruefe(!!neu, "Angebot angelegt");
  pruefe(neu?.category === "accommodation", "Kategorie übernommen");
  pruefe(Number(neu?.price) === 450, "Preis als Zahl gespeichert");

  await page.selectOption('.angebot:has-text("Hotel Adler") select', "favorite");
  await page.waitForTimeout(600);
  pruefe(page.__db.trip_items.find(p => p.id === "p1").status === "favorite", "Status geändert");

  await page.click('.angebot:has-text("Hotel Adler") .a-note');
  await page.waitForTimeout(400);
  await page.click('.sterne button:nth-child(5)');
  await page.click('.rp button:has-text("Speichern")');
  await page.waitForTimeout(900);
  pruefe(page.__db.trip_item_ratings.some(b => b.item_id === "p1" && b.rating === 5), "Bewertung gespeichert");
  pruefe((await page.textContent('.angebot:has-text("Hotel Adler") .a-note')).includes("5"),
    "Note erscheint am Angebot");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Benutzerverwaltung ───────────────────────────────────────────────
console.log("\n=== Benutzerverwaltung ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Einstellungen")');
  await page.waitForTimeout(400);
  await page.click('button:has-text("Admin")');
  await page.waitForTimeout(700);

  const t = await page.textContent("#content");
  pruefe(t.includes("Checklisten sind privat"), "Hinweis zur Privatheit steht da");
  pruefe(!t.includes("Alle Checklisten"), "keine Ansicht auf fremde Checklisten");

  await page.click('button:has-text("Konto anlegen")');
  await page.waitForTimeout(250);
  await page.fill('.neu input[maxlength="120"]', "Neue Person");
  await page.fill('.neu input[type=email]', "neu@beispiel.ch");
  await page.fill('.neu input[type=password]', "kurz");
  await page.click('.neu button[type=submit]');
  await page.waitForTimeout(400);
  pruefe((await page.textContent(".neu-fuss .schlecht")).includes("8 Zeichen"), "zu kurzes Passwort wird abgelehnt");

  // Lang genug, aber ohne Ziffer und Sonderzeichen: der Server würde es
  // ablehnen, also sagt es die App vorher.
  await page.fill('.neu input[type=password]', "einlangesPasswort");
  await page.click('.neu button[type=submit]');
  await page.waitForTimeout(400);
  pruefe(/Ziffer/.test(await page.textContent(".neu-fuss .schlecht")),
    "Passwort ohne Ziffer wird abgelehnt");

  // muss den Serverregeln genügen: Gross, klein, Ziffer, Sonderzeichen
  await page.fill('.neu input[type=password]', "Sommer2026!");
  await page.click('.neu button[type=submit]');
  await page.waitForTimeout(1000);
  pruefe(page.__db.profiles.some(p => p.email === "neu@beispiel.ch"), "Konto angelegt");
  pruefe(page.__db.organization_members.some(m => m.role === "user" && m.user_id === "u3"), "Rolle gesetzt");

  await page.click('.user-row:has-text("Andrea") button:has-text("Sperren")');
  await page.waitForTimeout(350);
  // "Sperren" ist als gefährlich markiert, der Knopf heisst darum btn-danger
  await page.click("#modalOverlay .modal-actions .btn:not(.btn-ghost)");
  await page.waitForTimeout(900);
  pruefe(page.__db.profiles.find(p => p.id === "u2").is_disabled === true, "Konto gesperrt");
  pruefe((await page.textContent('.user-row:has-text("Andrea")')).includes("gesperrt"), "Sperre ist sichtbar");

  // Löschen verlangt die abgetippte Adresse
  await page.click('.user-row:has-text("Andrea") button:has-text("Löschen")');
  await page.waitForTimeout(350);
  await page.fill("#modalOverlay input", "falsch@beispiel.ch");
  await page.click("#modalOverlay .modal-actions .btn:not(.btn-ghost)");
  await page.waitForTimeout(700);
  pruefe(page.__db.profiles.some(p => p.id === "u2"), "falsch abgetippt: nichts gelöscht");

  await page.click('.user-row:has-text("Andrea") button:has-text("Löschen")');
  await page.waitForTimeout(350);
  await page.fill("#modalOverlay input", "andrea@beispiel.ch");
  await page.click("#modalOverlay .modal-actions .btn:not(.btn-ghost)");
  await page.waitForTimeout(1000);
  pruefe(!page.__db.profiles.some(p => p.id === "u2"), "richtig abgetippt: gelöscht");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Symbolwahl ───────────────────────────────────────────────────────
console.log("\n=== Symbol ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(400);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-title');
  await page.waitForTimeout(800);
  await page.click(".sym-btn");
  await page.waitForTimeout(350);
  pruefe(await page.isVisible(".ip-raster"), "Symbolauswahl öffnet");

  const alle = await page.locator(".ip-raster button").count();
  await page.fill(".ip-suche", "reise");
  await page.waitForTimeout(250);
  const gefiltert = await page.locator(".ip-raster button").count();
  pruefe(gefiltert > 0 && gefiltert < alle, "Suche filtert: " + gefiltert + " von " + alle);

  await page.click(".ip-raster button >> nth=0");
  await page.waitForTimeout(800);
  const c1 = page.__db.checklists.find(c => c.id === "c1");
  pruefe(!!c1.icon, "Symbol gespeichert: " + c1.icon);
  pruefe((await page.textContent(".sym-btn")).trim() === c1.icon, "Symbol steht im Kopf");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Escape ───────────────────────────────────────────────────────────
console.log("\n=== Escape ===");
{
  const page = await neueSeite();
  await page.click('.nav-item:has-text("Checklisten")');
  await page.waitForTimeout(400);
  await page.click('.cl-card:has-text("Päckliste Südtirol") .cl-title');
  await page.waitForTimeout(800);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  pruefe((await page.locator("#detailOverlay.open").count()) === 0, "Escape schliesst das Detailfenster");

  await page.hover('.cl-card:has-text("Wocheneinkauf")');
  await page.click('.cl-card:has-text("Wocheneinkauf") .menu-knopf');
await page.waitForTimeout(250);
await page.click('.cl-card:has-text("Wocheneinkauf") .menu-liste button:has-text("Archivieren")');
  await page.waitForTimeout(350);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  pruefe(page.__db.checklists.find(c => c.id === "c2").archived === false,
    "Escape im Dialog gilt als Abbruch, nicht als Zustimmung");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Anmeldung: Passwortregeln und Google-Knopf ──────────────────────
console.log("\n=== Anmeldung ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  await stubbe(page, undefined, {abgemeldet: true});
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1200);

  pruefe(await page.isVisible("#loginScreen"), "Anmeldemaske erscheint");
  pruefe(await page.isVisible(".btn-google"), "Google-Knopf ist da");

  await page.click('.auth-tab:has-text("Registrieren")');
  await page.waitForTimeout(300);
  pruefe((await page.textContent(".pw-hinweis")).includes("Sonderzeichen"),
    "Passwortregeln stehen unter dem Feld");

  await page.locator('.form-group:has-text("Name") input').fill("Neue Person");
  await page.fill('input[type=email]', "neu@beispiel.ch");
  await page.locator('input[type=password]').first().fill("passwort123");
  await page.locator('input[type=password]').nth(1).fill("passwort123");
  await page.click('button[type=submit]');
  await page.waitForTimeout(600);
  const m = await page.textContent("#loginMsg");
  pruefe(/Grossbuchstabe/.test(m) && /Sonderzeichen/.test(m),
    "schwaches Passwort wird vor dem Absenden erklärt: " + JSON.stringify(m));
  pruefe(!page.__calls.some(c => c.pfad.includes("/auth/v1/signup")),
    "schwaches Passwort wird gar nicht erst abgeschickt");

  /* signInWithOAuth leitet den Browser weiter, statt eine Anfrage zu
     schicken. Die Weiterleitung wird darum abgebrochen — sonst wäre die
     Seite weg und nichts mehr prüfbar. */
  let ziel = null;
  await page.route("**/auth/v1/authorize**", route => {
    ziel = route.request().url();
    return route.abort();
  });
  await page.click(".btn-google");
  await page.waitForTimeout(1200);
  pruefe(ziel != null, "Klick startet eine Weiterleitung");
  pruefe(ziel != null && ziel.includes("provider=google"), "und zwar zu Google");
  pruefe(ziel != null && /redirect_to=/.test(ziel), "mit Rücksprungadresse in die App");

  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

// ─── Reisen hängt am globalen Schalter ───────────────────────────────
/* Reisen war bisher nur ein Häkchen im eigenen Profil: jede neue Person
   bekam den unfertigen Bereich sofort zu sehen. Darüber liegt jetzt ein
   Schalter, der für alle gilt und nur der obersten Verwaltung gehört. */
console.log("\n=== Reisen global abgeschaltet ===");
{
  const page = await browser.newPage({viewport: {width: 1280, height: 950}});
  page.__jsFehler = [];
  page.on("pageerror", e => page.__jsFehler.push(e.message));
  const d = standardDaten();
  d.global_flags.find(a => a.key === "trips_enabled").value = false;
  await stubbe(page, d);
  await page.goto(BASIS + "/index.html");
  await page.waitForTimeout(1500);

  const sicht = await page.evaluate(() => ({
    seitenleiste: [...document.querySelectorAll("#sidebar .nav-item")].map(b => b.innerText.trim()),
    unten: [...document.querySelectorAll("#bottomNav .bnav-item")].map(b => b.innerText.trim())
  }));
  pruefe(!sicht.seitenleiste.some(t => /Reisen/.test(t)),
    "nicht in der Seitenleiste: " + sicht.seitenleiste.join(" · "));
  pruefe(!sicht.unten.some(t => /Reisen/.test(t)), "auch nicht in der unteren Leiste");

  await page.click('.nav-item:has-text("Einstellungen")');
  await page.waitForTimeout(900);
  const txt = await page.textContent("#app");
  pruefe(!/Bereich „Reisen“ anzeigen/.test(txt),
    "kein persönlicher Schalter — er hätte keine Wirkung");
  pruefe(/Bereich „Reisen“ für alle freigeben/.test(txt),
    "dafür der Schalter der Verwaltung");

  /* u1 ist im Stub super_admin. Freigeben und nachsehen, ob der Bereich
     erscheint, ohne dass man neu laden muss. */
  await page.locator('.setting-row:has-text("für alle freigeben") input').click();
  await page.waitForTimeout(900);
  pruefe(page.__db.global_flags.find(a => a.key === "trips_enabled")?.value === true,
    "der Schalter ist in der Datenbank gespeichert");
  const nachher = await page.evaluate(() =>
    [...document.querySelectorAll("#sidebar .nav-item")].map(b => b.innerText.trim()));
  pruefe(nachher.some(t => /Reisen/.test(t)), "und Reisen steht sofort da: " + nachher.join(" · "));
  pruefe(/Bereich „Reisen“ anzeigen/.test(await page.textContent("#app")),
    "jetzt auch der persönliche Schalter");
  pruefe(page.__jsFehler.length === 0, "keine JS-Fehler" + (page.__jsFehler[0] ? ": " + page.__jsFehler[0] : ""));
  await page.close();
}

await browser.close();
console.log(fehler ? "\n" + fehler + " Prüfung(en) fehlgeschlagen" : "\nAlle Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
