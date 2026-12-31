import {describe, it, expect} from "vitest";
import {pruefePasswort, MIN_LAENGE, PASSWORT_HINWEIS} from "../../src/lib/passwort.js";

describe("pruefePasswort", () => {
  it("nimmt ein Passwort an, das alle vier Gruppen enthält", () => {
    expect(pruefePasswort("Sommer2026!")).toBeNull();
    expect(pruefePasswort("a1B!cdef")).toBeNull();
  });

  it("verlangt die Mindestlänge", () => {
    expect(pruefePasswort("A1b!")).toMatch(/mindestens 8/);
  });

  it("sagt, welche Gruppe fehlt", () => {
    expect(pruefePasswort("sommer2026!")).toMatch(/Grossbuchstaben/);
    expect(pruefePasswort("SOMMER2026!")).toMatch(/Kleinbuchstaben/);
    expect(pruefePasswort("SommerSommer!")).toMatch(/Ziffer/);
    expect(pruefePasswort("Sommer2026")).toMatch(/Sonderzeichen/);
  });

  it("zählt mehrere fehlende Gruppen in einem Satz auf", () => {
    const m = pruefePasswort("sommersommer");
    expect(m).toMatch(/Grossbuchstaben/);
    expect(m).toMatch(/Ziffer/);
    expect(m).toMatch(/Sonderzeichen/);
    expect(m).toMatch(/ und /);
  });

  it("verträgt leere Eingaben", () => {
    expect(pruefePasswort("")).toMatch(/Bitte gib ein Passwort/);
    expect(pruefePasswort(null)).toMatch(/Bitte gib ein Passwort/);
    expect(pruefePasswort(undefined)).toMatch(/Bitte gib ein Passwort/);
  });

  /* Das Passwort einer deutschsprachigen Person enthält oft Umlaute.
     Ein Umlaut ist ein Buchstabe und darf nicht als Sonderzeichen
     durchgehen — sonst sagt die App "passt" und der Server lehnt ab. */
  it("zählt Umlaute als Buchstaben, nicht als Sonderzeichen", () => {
    expect(pruefePasswort("Grüezi2026")).toMatch(/Sonderzeichen/);
    expect(pruefePasswort("ÜBERALL2026!")).toMatch(/Kleinbuchstaben/);
    expect(pruefePasswort("Grüezi2026!")).toBeNull();
  });

  it("der Hinweistext nennt die Mindestlänge", () => {
    expect(PASSWORT_HINWEIS).toContain(String(MIN_LAENGE));
    expect(PASSWORT_HINWEIS).toMatch(/Sonderzeichen/);
  });
});
