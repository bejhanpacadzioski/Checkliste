/* Zeilen durch Ziehen umsortieren.

   Umgesetzt mit Zeigerereignissen (pointer events) statt der HTML5-
   Drag-and-Drop-Schnittstelle: die funktioniert auf Mobilgeräten nicht
   zuverlässig, und die App wird überwiegend auf dem Handy benutzt.

   setPointerCapture sorgt dafür, dass alle Bewegungen beim Griff
   ankommen, auch wenn der Finger die Zeile verlässt. Das Ziel wird aus
   der y-Position gegenüber den Mittellinien der anderen Zeilen
   bestimmt. */
export function starteZiehen({ev, index, zeilen, aufAbschluss, aufVorschau}) {
  if (ev.button != null && ev.button !== 0) return;      // nur linke Maustaste
  ev.preventDefault();

  const griff = ev.currentTarget;
  try { griff.setPointerCapture(ev.pointerId); } catch { /* ältere Browser */ }

  let ziel = index;

  const berechneZiel = y => {
    const kasten = zeilen().map(el => el.getBoundingClientRect());
    for (let i = 0; i < kasten.length; i++) {
      const mitte = kasten[i].top + kasten[i].height / 2;
      if (y < mitte) return i;
    }
    return kasten.length - 1;
  };

  const bewegen = e => {
    const neu = berechneZiel(e.clientY);
    if (neu !== ziel) { ziel = neu; aufVorschau?.(index, ziel); }
  };

  const beenden = () => {
    griff.removeEventListener("pointermove", bewegen);
    griff.removeEventListener("pointerup", beenden);
    griff.removeEventListener("pointercancel", beenden);
    try { griff.releasePointerCapture(ev.pointerId); } catch { /* egal */ }
    if (ziel !== index) aufAbschluss(index, ziel);
    else aufAbschluss(index, index);                      // Aufräumen der Vorschau
  };

  griff.addEventListener("pointermove", bewegen);
  griff.addEventListener("pointerup", beenden);
  griff.addEventListener("pointercancel", beenden);
}
