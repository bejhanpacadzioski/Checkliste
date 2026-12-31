/* Darstellung und Umwandlung. Bewusst ohne DOM-Zugriff, damit sich alles
   hier ohne Browser testen lässt.

   escH und escA aus der früheren Fassung entfallen: Vue maskiert jeden
   Text in {{ }} und in gebundenen Attributen von sich aus. Das manuelle
   Maskieren war die häufigste Stelle, an der sich eine Lücke einschleicht
   — man muss nur einmal vergessen, es aufzurufen. */

export function fmtD(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("de-CH", {day: "2-digit", month: "2-digit", year: "2-digit"});
}

/* Nur http und https durchlassen: ein "javascript:"-Link in einem
   Datenbankfeld wäre sonst ausführbarer Code. */
export function safeUrl(u) {
  try {
    const x = new URL(String(u).trim());
    return /^https?:$/.test(x.protocol) ? x.href : "";
  } catch { return ""; }
}

export function pct(done, total) {
  return total ? Math.round(done / total * 100) : 0;
}

/* Browser benennen den PDF-Export nach document.title — ohne Zutun hiesse
   jede Datei "Checklists by Bejhan". Titel plus ISO-Datum ergibt einen
   sprechenden Namen, der sich zudem chronologisch sortiert. Zeichen, die
   Datei- oder Cloud-Systeme ablehnen, fallen weg. */
export function pdfFileName(title, heute = new Date()) {
  const datum = heute.getFullYear() + "-" +
    String(heute.getMonth() + 1).padStart(2, "0") + "-" +
    String(heute.getDate()).padStart(2, "0");
  let name = String(title || "")
    // Emoji, Symbole und Variantenselektoren: in Dateinamen zwar erlaubt,
    // aber unschön — und Browser verwerfen den Namen dann teilweise ganz.
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu, " ")
    .replace(/[\\/:*?"<>|#%{}$!'`@+=~\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (name.length > 70) {
    // an der Wortgrenze kürzen, damit kein Wortfragment stehen bleibt
    const kurz = name.slice(0, 70), luecke = kurz.lastIndexOf(" ");
    name = (luecke > 35 ? kurz.slice(0, luecke) : kurz) + "\u2026";
  }
  name = name.replace(/[.\s-]+$/, "").trim();
  if (!name) name = "Checkliste";
  return name + " " + datum;
}

/* Eine E-Mail-Adresse so weit prüfen, wie es im Browser sinnvoll ist:
   genau ein @, beidseitig etwas, und im hinteren Teil ein Punkt. Die
   endgültige Prüfung macht ohnehin die Datenbank. */
export function istEmail(v) {
  const s = String(v || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

export function normEmail(v) {
  return String(v || "").trim().toLowerCase();
}
