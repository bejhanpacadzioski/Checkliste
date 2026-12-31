import {describe, it, expect} from "vitest";
import {pdfText, pdfWrap} from "../../src/lib/pdf.js";

/* Schriftattrappe: jeder Buchstabe gleich breit, dadurch sind die
   erwarteten Umbrüche exakt vorhersagbar. */
const font = {widthOfTextAtSize: (t, size) => t.length * size};

describe("pdfText", () => {
  it("behält Umlaute und typografische Zeichen", () => {
    expect(pdfText("Päckliste — „Grösse“")).toBe("Päckliste — „Grösse“");
  });
  /* Die Standardschriften einer PDF beherrschen nur WinAnsi; ein Emoji
     liesse pdf-lib beim Zeichnen abbrechen. */
  it("entfernt Emoji statt abzubrechen", () => {
    expect(pdfText("Müsliriegel 🍫 und Nüsse")).toBe("Müsliriegel und Nüsse");
  });
  it("macht aus Zeilenumbrüchen Leerzeichen", () => {
    expect(pdfText("a\nb\tc")).toBe("a b c");
  });
  it("verträgt null", () => expect(pdfText(null)).toBe(""));
});

describe("pdfWrap", () => {
  it("bricht an Wortgrenzen um", () => {
    expect(pdfWrap("aa bb cc", font, 1, 5)).toEqual(["aa bb", "cc"]);
  });
  it("trennt ein einzelnes zu langes Wort hart", () => {
    expect(pdfWrap("abcdefgh", font, 1, 3)).toEqual(["abc", "def", "gh"]);
  });
  it("liefert bei leerem Text eine leere Zeile", () => {
    expect(pdfWrap("", font, 1, 10)).toEqual([""]);
  });
});
