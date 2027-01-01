/* Checkliste aus einer Webseite, einem Screenshot oder einer PDF
   übernehmen. Die eigentliche Auswertung macht eine Edge Function auf
   dem Server ("import-checklist") — hier wird nur hin- und
   zurückübersetzt.

   Warum serverseitig: der Schlüssel für den Auswertungsdienst darf
   nicht in den Browser. */
import {supabase, SB_URL} from "./supabase.js";

const MAX_BYTES = 8 * 1024 * 1024;   // darüber lehnt die Funktion ab

async function ruf(koerper) {
  const sitz = await supabase.auth.getSession();
  const token = sitz.data?.session?.access_token;
  if (!token) return {fehler: "Nicht angemeldet."};

  let res;
  try {
    res = await fetch(SB_URL + "/functions/v1/import-checklist", {
      method: "POST",
      headers: {"Content-Type": "application/json", Authorization: "Bearer " + token},
      body: JSON.stringify(koerper)
    });
  } catch (e) {
    return {fehler: "Netzwerkfehler: " + e.message};
  }

  let json = {};
  try { json = await res.json(); } catch { /* kein JSON */ }
  if (!res.ok || json.error) return {fehler: json.error || "Import fehlgeschlagen (" + res.status + ")"};

  const d = json.data || {};
  return {
    daten: {
      titel: d.title || "Importierte Checkliste",
      kategorien: (d.categories || []).map(c => ({
        titel: c.title || "Kategorie",
        eintraege: (c.items || []).map(String)
      })),
      ohne: (d.uncategorized || []).map(String)
    },
    /* Was die Auswertung über sich selbst sagt: wie viele Einträge sie
       fand, ob die Antwort abgeschnitten wurde, und — wenn nichts
       herauskam — warum. Ohne das sah ein leeres Ergebnis genauso aus
       wie ein geglücktes. */
    meta: json.meta || {}
  };
}

export const importiereVonUrl = url => ruf({url});
export const importiereText = text => ruf({text});

export async function importiereDatei(datei) {
  if (!datei) return {fehler: "Keine Datei gewählt."};
  if (datei.size > MAX_BYTES) return {fehler: "Die Datei ist zu gross (höchstens 8 MB)."};

  const istPdf = datei.type === "application/pdf" || /\.pdf$/i.test(datei.name);
  if (!istPdf && !datei.type.startsWith("image/")) {
    return {fehler: "Nur Bilder und PDF-Dateien können gelesen werden."};
  }

  const base64 = await new Promise((gut, schlecht) => {
    const leser = new FileReader();
    leser.onerror = () => schlecht(new Error("Datei konnte nicht gelesen werden"));
    // Ergebnis ist "data:<typ>;base64,<nutzdaten>" — nur die Nutzdaten senden
    leser.onload = () => gut(String(leser.result).split(",")[1] || "");
    leser.readAsDataURL(datei);
  }).catch(e => ({fehler: e.message}));

  if (typeof base64 !== "string") return base64;
  return ruf(istPdf ? {pdf: base64} : {image: base64, mediaType: datei.type});
}
