/* Das Raten eines Symbols darf nie dreist sein: lieber keines als ein
   falsches. Diese Prüfungen halten beides fest — was es treffen muss,
   und wo es die Finger lassen soll. */
import {describe, it, expect} from "vitest";
import {rateSymbol, rateSymbolAusInhalt, sucheSymbole, SYMBOLE, GRUPPEN}
  from "../../src/lib/icons.js";

describe("Symbolbibliothek", () => {
  it("hat keine doppelten Zeichen", () => {
    const zeichen = SYMBOLE.map(([z]) => z);
    expect(new Set(zeichen).size).toBe(zeichen.length);
  });

  it("gibt zu jedem Zeichen deutsche und englische Wörter", () => {
    for (const [zeichen, de, en] of SYMBOLE) {
      expect(de, zeichen).toBeTruthy();
      expect(en, zeichen).toBeTruthy();
    }
  });

  it("führt alle Zeichen in genau einer Gruppe", () => {
    const ausGruppen = GRUPPEN.flatMap(([, liste]) => liste.map(([z]) => z));
    expect(ausGruppen.sort()).toEqual(SYMBOLE.map(([z]) => z).sort());
  });
});

describe("Suche", () => {
  it("findet auf Deutsch", () => {
    expect(sucheSymbole("flug").map(([z]) => z)).toContain("✈️");
  });

  it("findet dasselbe auf Englisch", () => {
    expect(sucheSymbole("flight").map(([z]) => z)).toContain("✈️");
  });

  it("findet Länder in beiden Sprachen", () => {
    expect(sucheSymbole("australien").map(([z]) => z)).toContain("🇦🇺");
    expect(sucheSymbole("australia").map(([z]) => z)).toContain("🇦🇺");
  });

  it("kommt mit Umlauten und deren Ersatzschreibung zurecht", () => {
    for (const wort of ["österreich", "oesterreich", "Österreich"])
      expect(sucheSymbole(wort).map(([z]) => z), wort).toContain("🇦🇹");
  });

  it("verlangt alle getippten Wörter", () => {
    expect(sucheSymbole("flug kuchen")).toHaveLength(0);
  });

  it("gibt ohne Eingabe alles zurück", () => {
    expect(sucheSymbole("")).toHaveLength(SYMBOLE.length);
    expect(sucheSymbole("   ")).toHaveLength(SYMBOLE.length);
  });
});

describe("Symbol aus dem Titel raten", () => {
  it.each([
    ["Reise nach Australien", "🇦🇺"],
    ["Japan 2027",            "🇯🇵"],
    ["Packliste Mallorca",    "🇪🇸"],
    ["Business Trip London",  "🇬🇧"],
    ["Wocheneinkauf",         "🛒"],
    ["grocery shopping",      "🛒"],
    ["Putzplan",              "🧹"],
    ["Geburtstag Mama",       "🎂"],
    ["Weihnachten",           "🎄"],
    ["Hochzeit Anna",         "💍"],
    ["Zahnarzttermin",        "🦷"],
    ["Umzug März",            "📦"],
    ["Essen",                 "🍽️"]
  ])("„%s“ wird zu %s", (titel, erwartet) => {
    expect(rateSymbol(titel)).toBe(erwartet);
  });

  it("gibt Flaggen den Vorrang vor allgemeinen Treffern", () => {
    // „Reise“ allein führt zum Flugzeug, mit Land zur Flagge
    expect(rateSymbol("Reise")).toBe("✈️");
    expect(rateSymbol("Reise nach Italien")).toBe("🇮🇹");
  });

  it("findet das Stichwort auch mitten im zusammengesetzten Wort", () => {
    expect(rateSymbol("Päckliste")).toBe("🧳");
    expect(rateSymbol("Wocheneinkauf")).toBe("🛒");
    expect(rateSymbol("Arbeitsplan")).toBe("💼");
    expect(rateSymbol("Skiferien")).toBe("🎿");
  });

  it("rät lieber gar nichts, als etwas Falsches", () => {
    for (const titel of ["xyzzy", "Blubb", "ABC", "", "   ", null, undefined])
      expect(rateSymbol(titel), String(titel)).toBeNull();
  });

  it("lässt sich von kurzen Zufallsfolgen nicht verleiten", () => {
    // „eis“ steckt in „Reise“ — darf aber kein Speiseeis geben
    expect(rateSymbol("Reise nach Rom")).toBe("🇮🇹");
    // „us“ in „Bus“ darf nicht die USA-Flagge auslösen
    expect(rateSymbol("Bus")).toBe("🚌");
  });
});

describe("Symbol aus Titel und Inhalt", () => {
  const faelle = [
    ["Reise nach Australien", [],                                        "🇦🇺", "Titel allein genügt"],
    ["Reise nach Australien", ["T-Shirt", "Hose", "Pullover"],           "🇦🇺", "Titel schlägt Inhalt"],
    ["Wochenende", ["Zelt", "Schlafsack", "Taschenlampe", "Gaskocher"],  "🏕️", "Inhalt rettet nichtssagenden Titel"],
    ["Liste", ["Milch", "Brot", "Butter", "Eier"],                       "🛒", "Gruppe statt Einzelzeichen"],
    ["Wochenplan", ["Steuererklärung", "Rechnungen", "Bank"],            "💼", "Gruppe Arbeit"],
    ["Packliste", ["Adapter Italien", "Socken", "Hemd"],                 "🧳", "Titel sagt doch etwas"],
    ["Einkaufsliste", ["Brot", "Brötchen", "Baguette"],                  "🛒", "Einkauf bleibt Einkauf"]
  ];
  for (const [titel, zeilen, erwartet, was] of faelle) {
    it(was + ": „" + titel + "“", () => {
      expect(rateSymbolAusInhalt(titel, zeilen)).toBe(erwartet);
    });
  }

  it("lässt einen einzelnen Eintrag nicht über eine lange Liste bestimmen", () => {
    // Ein Zelt unter lauter Lebensmitteln macht daraus kein Camping
    const lang = ["Milch", "Brot", "Butter", "Eier", "Käse", "Zelt"];
    expect(rateSymbolAusInhalt("Liste", lang)).toBe("🛒");
  });

  it("wertet Flaggen im Inhalt nicht besonders", () => {
    // Sonst machte ein „Adapter Italien“ aus jeder Packliste eine Italienreise
    const erg = rateSymbolAusInhalt("Sachen", ["Adapter Italien", "Ladekabel", "Powerbank"]);
    expect(erg).not.toBe("🇮🇹");
  });

  it("rät auch mit Inhalt lieber gar nichts, als etwas Falsches", () => {
    expect(rateSymbolAusInhalt("Blubb", ["xyzzy", "fasel", "schwafel"])).toBeNull();
    expect(rateSymbolAusInhalt("", [])).toBeNull();
  });

  it("verträgt fehlende Einträge", () => {
    expect(rateSymbolAusInhalt("Reise nach Rom")).toBe("🇮🇹");
    expect(rateSymbolAusInhalt("Reise nach Rom", null)).toBe("🇮🇹");
  });

  it("kennt jedes Leitsymbol einer Gruppe", () => {
    // Die Gruppenabstimmung darf nie ein Zeichen liefern, das es nicht gibt
    const vorhanden = new Set(SYMBOLE.map(([z]) => z));
    for (const z of ["🧳", "🏠", "🛒", "💼"]) expect(vorhanden.has(z), z).toBe(true);
  });
});
