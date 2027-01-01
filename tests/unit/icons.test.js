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

/* Die vollständige Liste kommt aus einer erzeugten Datei. Geprüft wird
   hier nicht ihr Inhalt — den verantwortet Unicode —, sondern dass sie
   richtig zusammengesetzt wird und das Raten nicht verdirbt. */
describe("Vollständige Symbolliste", () => {
  it("enthält alle Länderflaggen, auch die gemeldeten", async () => {
    const {ladeAlleSymbole, sucheSymbole} = await import("../../src/lib/icons.js");
    const {liste} = await ladeAlleSymbole();
    for (const [frage, zeichen] of [
      ["bosnien", "🇧🇦"], ["mazedonien", "🇲🇰"], ["nordmazedonien", "🇲🇰"],
      ["serbien", "🇷🇸"], ["kosovo", "🇽🇰"], ["albanien", "🇦🇱"], ["kroatien", "🇭🇷"]
    ]) {
      const t = sucheSymbole(frage, liste).map(([z]) => z);
      expect(t, frage).toContain(zeichen);
    }
  });

  it("hat keine doppelten Zeichen", async () => {
    const {ladeAlleSymbole} = await import("../../src/lib/icons.js");
    const {liste} = await ladeAlleSymbole();
    const z = liste.map(([x]) => x);
    expect(new Set(z).size).toBe(z.length);
    expect(z.length).toBeGreaterThan(1800);
  });

  it("ordnet jedes Zeichen genau einer Gruppe zu", async () => {
    const {ladeAlleSymbole} = await import("../../src/lib/icons.js");
    const {liste, gruppen} = await ladeAlleSymbole();
    const inGruppen = gruppen.flatMap(([, l]) => l.map(([z]) => z));
    expect(inGruppen.length).toBe(liste.length);
    expect(new Set(inGruppen).size).toBe(liste.length);
  });

  it("behält die gepflegten Stichwörter", async () => {
    const {ladeAlleSymbole, sucheSymbole} = await import("../../src/lib/icons.js");
    const {liste} = await ladeAlleSymbole();
    // Diese Wörter stehen in keiner Unicode-Tabelle
    for (const [frage, zeichen] of [
      ["migros", "🛒"], ["päckliste", "🧳"], ["gipfeli", "🥐"], ["putzen", "🧹"]
    ]) {
      const t = sucheSymbole(frage, liste).map(([z]) => z);
      expect(t, frage).toContain(zeichen);
    }
  });

  it("stellt die gepflegten Zeichen in ihrer Gruppe voran", async () => {
    const {ladeAlleSymbole} = await import("../../src/lib/icons.js");
    const {gruppen} = await ladeAlleSymbole();
    const flaggen = gruppen.find(([n]) => n === "Flaggen")[1].map(([z]) => z);
    expect(flaggen.slice(0, 3)).toEqual(["🇨🇭", "🇩🇪", "🇦🇹"]);
  });

  it("lässt das Raten unberührt", async () => {
    // Das Raten darf nur aus den geprüften Stichwörtern schöpfen,
    // sonst wird es mit zweitausend Zeichen Glückssache.
    const {ladeAlleSymbole, rateSymbol} = await import("../../src/lib/icons.js");
    await ladeAlleSymbole();
    expect(rateSymbol("Reise nach Australien")).toBe("🇦🇺");
    expect(rateSymbol("Wocheneinkauf")).toBe("🛒");
    expect(rateSymbol("Blubb")).toBeNull();
  });

  it("liefert beim zweiten Mal dasselbe Ergebnis, ohne neu zu laden", async () => {
    const {ladeAlleSymbole} = await import("../../src/lib/icons.js");
    const a = await ladeAlleSymbole();
    const b = await ladeAlleSymbole();
    expect(a).toBe(b);
  });
});
