/* Klickt man in einen Eintrag, soll der Cursor dort stehen, wo geklickt
   wurde — nicht der ganze Text markiert sein. Ein Eingabefeld, das gerade
   erst eingeblendet wird, bekommt vom Browser keine Cursorposition aus
   dem Klick, darum wird sie hier aus der x-Koordinate berechnet.

   Gemessen wird mit genau der Schrift des Feldes auf einem Canvas; eine
   binäre Suche findet den Buchstaben, an dessen Grenze der Klick lag. */
export function caretOffsetFromX(inp, clientX) {
  try {
    const r = inp.getBoundingClientRect(), cs = getComputedStyle(inp);
    const x = clientX - r.left - (parseFloat(cs.paddingLeft) || 0)
      - (parseFloat(cs.borderLeftWidth) || 0) + (inp.scrollLeft || 0);
    const t = inp.value;
    if (!t || !(x > 0)) return 0;

    const cv = caretOffsetFromX._cv || (caretOffsetFromX._cv = document.createElement("canvas"));
    const ctx = cv.getContext("2d");
    ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].filter(Boolean).join(" ");
    const tt = cs.textTransform, ls = parseFloat(cs.letterSpacing) || 0;
    const gezeigt = v => tt === "uppercase" ? v.toUpperCase() : tt === "lowercase" ? v.toLowerCase() : v;
    const w = v => ctx.measureText(gezeigt(v)).width + ls * v.length;

    if (w(t) <= x) return t.length;
    let lo = 0, hi = t.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (w(t.slice(0, mid + 1)) < x) lo = mid + 1; else hi = mid;
    }
    // an die nähere der beiden Buchstabengrenzen rücken
    if (lo < t.length && Math.abs(x - w(t.slice(0, lo + 1))) < Math.abs(x - w(t.slice(0, lo)))) lo++;
    return lo;
  } catch { return null; }
}

export function focusAtClick(inp, ev) {
  if (!inp) return;
  inp.focus();
  let pos = null;
  const x = ev && typeof ev.clientX === "number" && ev.clientX > 0 ? ev.clientX : null;
  if (x !== null) pos = caretOffsetFromX(inp, x);
  if (pos == null) pos = inp.value.length;   // Tastatur statt Klick: ans Ende, nie alles markieren
  try { inp.setSelectionRange(pos, pos); } catch { /* manche Feldtypen können das nicht */ }
}
