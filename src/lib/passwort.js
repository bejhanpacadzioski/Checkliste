/* Passwortregeln — dieselben, die Supabase serverseitig durchsetzt.

   Der Server lehnt ein zu schwaches Passwort ohnehin ab. Die Prüfung
   hier davor hat einen anderen Zweck: sie sagt der Person vor dem
   Absenden, was genau fehlt, statt sie mit einer Serverfehlermeldung
   stehen zu lassen. Weicht eine der beiden Seiten ab, gewinnt immer
   der Server — darum müssen die Werte hier zu den Einstellungen unter
   Authentication → Providers → Email passen:

     Minimum password length: 8
     Password requirements:   Lowercase, uppercase letters,
                              digits and symbols

   Ändert sich die Einstellung dort, ändere MIN_LAENGE beziehungsweise
   die Gruppen hier mit. */

export const MIN_LAENGE = 8;

const GRUPPEN = [
  {pruef: pw => /[a-zäöüàéèê]/.test(pw),            fehlt: "einen Kleinbuchstaben"},
  {pruef: pw => /[A-ZÄÖÜÀÉÈÊ]/.test(pw),            fehlt: "einen Grossbuchstaben"},
  {pruef: pw => /[0-9]/.test(pw),                   fehlt: "eine Ziffer"},
  {pruef: pw => /[^A-Za-zÄÖÜäöüÀÉÈÊàéèê0-9]/.test(pw), fehlt: "ein Sonderzeichen (z.B. ! ? # -)"}
];

/* Gibt null zurück, wenn das Passwort passt, sonst einen Satz, der
   sagt, was fehlt. */
export function pruefePasswort(pw) {
  const p = String(pw || "");
  if (!p) return "Bitte gib ein Passwort ein.";
  if (p.length < MIN_LAENGE) {
    return "Das Passwort braucht mindestens " + MIN_LAENGE + " Zeichen.";
  }
  const fehlt = GRUPPEN.filter(g => !g.pruef(p)).map(g => g.fehlt);
  if (!fehlt.length) return null;

  const liste = fehlt.length === 1
    ? fehlt[0]
    : fehlt.slice(0, -1).join(", ") + " und " + fehlt.at(-1);
  return "Es fehlt noch " + liste + ".";
}

/* Kurzer Hinweis für unter das Eingabefeld. */
export const PASSWORT_HINWEIS =
  "Mindestens " + MIN_LAENGE +
  " Zeichen, mit Gross- und Kleinbuchstaben, einer Ziffer und einem Sonderzeichen.";
