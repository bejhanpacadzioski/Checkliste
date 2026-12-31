import {describe, it, expect} from "vitest";
import {fmtD, safeUrl, pct, pdfFileName, istEmail, normEmail} from "../../src/lib/format.js";

describe("fmtD", () => {
  it("formatiert im Schweizer Format", () => expect(fmtD("2026-12-30T10:00:00Z")).toBe("30.12.26"));
  it("liefert bei leerem Wert einen leeren Text", () => {
    expect(fmtD(null)).toBe("");
    expect(fmtD("")).toBe("");
  });
});

describe("safeUrl", () => {
  it("lässt http und https durch", () => {
    expect(safeUrl("https://beispiel.ch/x")).toBe("https://beispiel.ch/x");
    expect(safeUrl("http://beispiel.ch/")).toBe("http://beispiel.ch/");
  });
  /* Ein Link aus der Datenbank könnte sonst ausführbarer Code sein. */
  it("blockt javascript: und data:", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("");
    expect(safeUrl("data:text/html,<script>alert(1)</script>")).toBe("");
  });
  it("blockt Unsinn statt zu werfen", () => {
    expect(safeUrl("keine url")).toBe("");
    expect(safeUrl(null)).toBe("");
  });
});

describe("pct", () => {
  it("rechnet Prozente", () => expect(pct(1, 4)).toBe(25));
  it("teilt nicht durch null", () => expect(pct(0, 0)).toBe(0));
  it("rundet kaufmännisch", () => expect(pct(1, 3)).toBe(33));
});

describe("pdfFileName", () => {
  const tag = new Date(2026, 11, 30);
  it("hängt das Datum an", () => expect(pdfFileName("Einkauf", tag)).toBe("Einkauf 2026-12-30"));
  it("behält Umlaute", () => expect(pdfFileName("Päckliste", tag)).toBe("Päckliste 2026-12-30"));
  /* Emoji sind in Dateinamen zwar erlaubt, aber Browser verwerfen den
     Namen dann teilweise ganz. */
  it("entfernt Emoji", () => expect(pdfFileName("Einkauf 🛒 Migros", tag)).toBe("Einkauf Migros 2026-12-30"));
  it("entfernt für Dateisysteme verbotene Zeichen", () =>
    expect(pdfFileName('A/B:C*D?E"F<G>H|I', tag)).toBe("A B C D E F G H I 2026-12-30"));
  it("fällt auf einen Standardnamen zurück", () => expect(pdfFileName("", tag)).toBe("Checkliste 2026-12-30"));
  it("kürzt an der Wortgrenze", () => {
    const lang = "Sehr lange Checkliste mit vielen Wörtern die zusammen deutlich über siebzig Zeichen ergeben";
    const n = pdfFileName(lang, tag);
    expect(n.length).toBeLessThan(lang.length);
    expect(n).toContain("…");
    expect(n.endsWith("2026-12-30")).toBe(true);
  });
});

describe("istEmail", () => {
  it("nimmt gültige Adressen an", () => {
    expect(istEmail("a@b.ch")).toBe(true);
    expect(istEmail(" vorname.name@firma.co.uk ")).toBe(true);
  });
  it("weist unvollständige ab", () => {
    expect(istEmail("keine")).toBe(false);
    expect(istEmail("a@b")).toBe(false);
    expect(istEmail("a@@b.ch")).toBe(false);
    expect(istEmail("")).toBe(false);
    expect(istEmail(null)).toBe(false);
  });
});

describe("normEmail", () => {
  it("schneidet und kleinschreibt", () => expect(normEmail("  A@B.CH ")).toBe("a@b.ch"));
});
