import {pdfFileName} from "./format.js";

/* ---------- Weg 1: Druckfunktion des Browsers ----------
   Erzeugt ein statisches Abbild. Der Dateiname kommt aus document.title,
   darum wird der kurz gesetzt und danach zuverlässig zurückgenommen. */
export function printWithFilename(title) {
  const vorher = document.title;
  let zurueck = false;
  const restore = () => {
    if (zurueck) return;
    zurueck = true;
    document.title = vorher;
    window.removeEventListener("afterprint", restore);
  };
  document.title = pdfFileName(title);
  window.addEventListener("afterprint", restore);
  setTimeout(() => {
    try { window.print(); } finally { setTimeout(restore, 1500); }
  }, 150);
}

/* ---------- Weg 2: PDF mit echten Ankreuzfeldern ----------
   pdf-lib wiegt rund 500 KB und wird darum erst beim Export geladen.
   Vite macht daraus von sich aus ein eigenes Bündel. */

/* Die Standardschriften einer PDF können nur WinAnsi darstellen. Umlaute
   und typografische Anführungszeichen sind enthalten, Emoji nicht — die
   würden pdf-lib beim Zeichnen abbrechen lassen und fallen darum weg. */
const WINANSI_SONDER = new Set([0x20AC,0x201A,0x0192,0x201E,0x2026,0x2020,0x2021,0x02C6,0x2030,
  0x0160,0x2039,0x0152,0x017D,0x2018,0x2019,0x201C,0x201D,0x2022,0x2013,0x2014,0x02DC,0x2122,
  0x0161,0x203A,0x0153,0x017E,0x0178]);

export function pdfText(v) {
  let out = "";
  for (const ch of String(v == null ? "" : v)) {
    const c = ch.codePointAt(0);
    if (c === 9 || c === 10 || c === 13) { out += " "; continue; }
    if ((c >= 32 && c <= 126) || (c >= 160 && c <= 255) || WINANSI_SONDER.has(c)) out += ch;
  }
  return out.replace(/\s+/g, " ").trim();
}

export function pdfWrap(text, font, size, maxW) {
  const worte = pdfText(text).split(" ").filter(Boolean);
  if (!worte.length) return [""];
  const zeilen = [];
  let akt = worte[0];
  for (let i = 1; i < worte.length; i++) {
    const test = akt + " " + worte[i];
    if (font.widthOfTextAtSize(test, size) <= maxW) akt = test;
    else { zeilen.push(akt); akt = worte[i]; }
  }
  zeilen.push(akt);
  const fertig = [];
  for (const z of zeilen) {
    if (font.widthOfTextAtSize(z, size) <= maxW) { fertig.push(z); continue; }
    let puffer = "";                      // einzelnes überlanges Wort hart trennen
    for (const ch of z) {
      if (puffer && font.widthOfTextAtSize(puffer + ch, size) > maxW) { fertig.push(puffer); puffer = ch; }
      else puffer += ch;
    }
    if (puffer) fertig.push(puffer);
  }
  return fertig;
}

export function downloadBytes(bytes, dateiname) {
  const url = URL.createObjectURL(new Blob([bytes], {type: "application/pdf"}));
  const a = document.createElement("a");
  a.href = url; a.download = dateiname; a.style.display = "none";
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
}

/* Erwartet die fertig geladenen Daten, damit diese Funktion nichts von
   der Datenbank wissen muss: {titel, beschreibung, bloecke:[{titel,eintraege}]} */
export async function buildCheckboxPdf({titel, beschreibung, bloecke}) {
  const {PDFDocument, StandardFonts, rgb} = await import("pdf-lib");

  const alle = bloecke.flatMap(b => b.eintraege);
  const gesamt = alle.length, erledigt = alle.filter(i => i.is_checked).length;
  const prozent = gesamt ? Math.round(erledigt / gesamt * 100) : 0;

  const doc = await PDFDocument.create();
  doc.setTitle(pdfText(titel || "Checkliste"));
  doc.setCreator("Checklists by Bejhan");
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const fett = await doc.embedFont(StandardFonts.HelveticaBold);
  const form = doc.getForm();

  const BREITE = 595.28, HOEHE = 841.89, RAND = 46, UNTEN = 52;
  const AKZENT = rgb(0.388, 0.400, 0.945);     // dasselbe Indigo wie in der App
  const TEXT = rgb(0.08, 0.09, 0.16), GRAU = rgb(0.42, 0.45, 0.52), HELL = rgb(0.85, 0.86, 0.89);

  const seiten = [];
  let seite, y;
  const neueSeite = () => { seite = doc.addPage([BREITE, HOEHE]); seiten.push(seite); y = HOEHE - RAND; };
  const platz = n => { if (y - n < UNTEN) neueSeite(); };
  neueSeite();

  pdfWrap(titel || "Checkliste", fett, 19, BREITE - 2 * RAND - 120)
    .forEach(z => { seite.drawText(z, {x: RAND, y: y - 16, size: 19, font: fett, color: TEXT}); y -= 23; });
  y -= 2;
  if (beschreibung) {
    pdfWrap(beschreibung, normal, 9.5, BREITE - 2 * RAND - 120).slice(0, 2)
      .forEach(z => { seite.drawText(z, {x: RAND, y: y - 9, size: 9.5, font: normal, color: GRAU}); y -= 13; });
  }
  seite.drawText("Exportiert am " + new Date().toLocaleDateString("de-CH"),
    {x: RAND, y: y - 9, size: 9.5, font: normal, color: GRAU});
  y -= 13;

  const pTxt = prozent + "%";
  seiten[0].drawText(pTxt, {x: BREITE - RAND - fett.widthOfTextAtSize(pTxt, 17), y: HOEHE - RAND - 16, size: 17, font: fett, color: AKZENT});
  const sub = erledigt + " von " + gesamt + " erledigt";
  seiten[0].drawText(sub, {x: BREITE - RAND - normal.widthOfTextAtSize(sub, 8.5), y: HOEHE - RAND - 29, size: 8.5, font: normal, color: GRAU});

  y -= 8;
  seite.drawLine({start: {x: RAND, y}, end: {x: BREITE - RAND, y}, thickness: 2, color: AKZENT});
  y -= 24;

  const ZEILE = 13, ABSTAND = 9, BOX = 12;
  const textX = RAND + BOX + 10, textBreite = BREITE - RAND - textX;
  let nr = 0;

  for (const block of bloecke) {
    if (!block.eintraege.length) continue;
    platz(34 + ZEILE);                        // Überschrift nie allein am Seitenende
    seite.drawRectangle({x: RAND, y: y - 1, width: 6, height: 6, color: AKZENT});
    seite.drawText(pdfText(block.titel).toUpperCase(), {x: RAND + 12, y: y - 1, size: 10, font: fett, color: AKZENT});
    y -= 9;
    seite.drawLine({start: {x: RAND, y}, end: {x: BREITE - RAND, y}, thickness: .7, color: HELL});
    y -= 17;

    for (const it of block.eintraege) {
      const zeilen = pdfWrap(it.title, normal, 11, textBreite);
      platz(zeilen.length * ZEILE + ABSTAND);
      const oben = y;
      const kasten = form.createCheckBox("eintrag_" + (++nr));
      kasten.addToPage(seite, {
        x: RAND, y: oben - BOX + 2.5, width: BOX, height: BOX,
        borderWidth: 1, borderColor: rgb(0.55, 0.58, 0.64), backgroundColor: rgb(1, 1, 1)
      });
      if (it.is_checked) kasten.check();
      zeilen.forEach((z, i) => {
        seite.drawText(z, {x: textX, y: oben - 10 - i * ZEILE, size: 11, font: normal,
          color: it.is_checked ? rgb(0.60, 0.63, 0.69) : TEXT});
        if (it.is_checked) {
          const w = normal.widthOfTextAtSize(z, 11);
          seite.drawLine({start: {x: textX, y: oben - 6.5 - i * ZEILE}, end: {x: textX + w, y: oben - 6.5 - i * ZEILE},
            thickness: .7, color: rgb(0.70, 0.72, 0.78)});
        }
      });
      y = oben - zeilen.length * ZEILE - ABSTAND;
    }
    y -= 10;
  }
  if (!gesamt) seite.drawText("Diese Checkliste hat noch keine Eintr\u00e4ge.", {x: RAND, y: y - 10, size: 11, font: normal, color: GRAU});

  // Fusszeilen erst jetzt: vorher ist die Gesamtzahl der Seiten unbekannt
  seiten.forEach((sp, i) => {
    const t = "Erstellt mit Checklists  \u00b7  Seite " + (i + 1) + " von " + seiten.length;
    sp.drawLine({start: {x: RAND, y: UNTEN - 6}, end: {x: BREITE - RAND, y: UNTEN - 6}, thickness: .7, color: HELL});
    sp.drawText(t, {x: (BREITE - normal.widthOfTextAtSize(t, 8)) / 2, y: UNTEN - 19, size: 8, font: normal, color: rgb(0.68, 0.70, 0.75)});
  });

  // Felder bleiben anklickbar: kein form.flatten()
  return doc.save();
}
