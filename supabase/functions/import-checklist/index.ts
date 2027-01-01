/* Checkliste aus einer Webseite, einem Bild oder einer PDF gewinnen.
 *
 * Diese Datei lag bisher nur auf dem Server und in keinem Repository.
 * Das heisst: niemand konnte sehen, was sie tut, und eine Änderung war
 * nicht nachvollziehbar. Jetzt liegt sie hier.
 *
 * Warum überhaupt serverseitig: der Schlüssel für die Auswertung darf
 * nicht in den Browser.
 *
 * Was beim Umschreiben wichtig war:
 *
 *  - Die alte Fassung gab bei jedem Ausgang HTTP 200 zurück, auch wenn
 *    nichts gefunden wurde. Von aussen sah ein leeres Ergebnis aus wie
 *    ein geglücktes. Jetzt sagt die Antwort, was geschah.
 *  - Sie protokollierte nichts. Man konnte hinterher nicht feststellen,
 *    woran ein Import scheiterte. Jetzt steht die Diagnose im Log —
 *    Zahlen und Gründe, nie der Inhalt der Nutzerin oder des Nutzers.
 *  - max_tokens lag bei 2048. Eine längere Packliste wurde mitten im
 *    JSON abgeschnitten, das Parsen scheiterte, und die Meldung lautete
 *    nur "KI-Antwort konnte nicht geparst werden".
 */

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/* Das neuere Modell zuerst; lässt es sich nicht ansprechen, das
   bisherige. So bringt ein Modellwechsel den Import nicht zum
   Erliegen. */
const MODELLE = ["claude-sonnet-5-6", "claude-sonnet-4-6"];
const MAX_TOKENS = 8192;

const SYSTEM_PROMPT = `Du liest Inhalte (Text, Bild oder PDF) und gewinnst daraus eine Checkliste, Packliste oder Aufgabenliste.

Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Text davor oder danach, in genau diesem Aufbau:
{
  "title": "Kurzer Titel",
  "categories": [{ "title": "Kategoriename", "items": ["Eintrag 1", "Eintrag 2"] }],
  "uncategorized": ["Eintrag ohne Kategorie"],
  "note": "nur falls nichts Brauchbares gefunden wurde: ein Satz, woran es lag"
}

Regeln:
- Übernimm ALLE Einträge, die du findest, auch wenn es viele sind. Kürze nicht.
- Erkenne vorhandene Gruppen (etwa "Kleidung", "Dokumente", "Elektronik") und gib sie als categories zurück. Ohne erkennbare Gruppierung gehört alles nach "uncategorized" und categories bleibt leer.
- Bei mehrseitigen Dokumenten: jede Seite ansehen, Einträge aller Seiten zusammenfassen.
- Bei Tabellen: jede Zeile ist in der Regel ein Eintrag. Mengenangaben gehören in den Eintragstext ("2x Ladekabel").
- Abgehakte und nicht abgehakte Einträge gleichermassen übernehmen.
- Keine Werbetexte, Navigation, Kopf- und Fusszeilen, Seitenzahlen.
- Kurze Eintragstexte, keine ganzen Sätze.
- Ohne erkennbaren Titel einen kurzen passenden wählen.
- Findest du wirklich keine Listeneinträge, gib leere Listen zurück UND setze "note" mit dem Grund, zum Beispiel "Das Dokument enthält Fliesstext ohne Listenstruktur".

Antworte auf Deutsch.`;

type KiErgebnis = {
  daten: any;
  modell: string;
  abgeschnitten: boolean;
  tokens: { ein: number; aus: number };
};

async function frageKi(schluessel: string, inhalt: unknown[]): Promise<KiErgebnis> {
  let letzterFehler = "";

  for (const modell of MODELLE) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": schluessel,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: modell,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: inhalt }],
      }),
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const meldung = json?.error?.message || `HTTP ${res.status}`;

      /* Nur bei einem Modellproblem weiterprobieren; sonst abbrechen,
         damit ein Schlüssel- oder Kontingentfehler nicht verschleiert
         wird.

         Wichtig ist der 403: „Dein Konto hat keinen Zugriff auf dieses
         Modell“ kommt nicht als 404. Fiele der Rückfall darauf nicht
         an, wäre der Import ganz gescheitert — schlechter als vorher.
         Ein falscher Schlüssel (401), ein erschöpftes Kontingent (429)
         und ein Serverfehler (500) sind dagegen kein Modellproblem und
         sollen durchschlagen. */
      const modellUnbekannt =
        (res.status === 404 || res.status === 403) &&
          (/model/i.test(meldung) || /access|permission|not.?available|entitle/i.test(meldung)) ||
        /model/i.test(meldung) &&
          /not.?found|does not exist|invalid|not.?available|unsupported/i.test(meldung);
      console.log(JSON.stringify({ schritt: "ki", modell, ok: false, status: res.status, weiter: modellUnbekannt }));
      if (modellUnbekannt) { letzterFehler = meldung; continue; }
      throw new Error(meldung);
    }

    const text = json?.content?.[0]?.text ?? "";
    const abgeschnitten = json?.stop_reason === "max_tokens";
    const tokens = {
      ein: json?.usage?.input_tokens ?? 0,
      aus: json?.usage?.output_tokens ?? 0,
    };

    const daten = holeJson(text);
    if (!daten) {
      console.log(JSON.stringify({ schritt: "parsen", modell, ok: false, abgeschnitten, laenge: text.length }));
      throw new Error(abgeschnitten
        ? "Die Liste ist zu lang für eine Antwort. Bitte das Dokument aufteilen."
        : "Die Antwort der Auswertung war unlesbar.");
    }

    console.log(JSON.stringify({ schritt: "ki", modell, ok: true, abgeschnitten, tokens }));
    return { daten, modell, abgeschnitten, tokens };
  }

  throw new Error(letzterFehler || "Kein verwendbares Modell erreichbar.");
}

/* Das JSON aus der Antwort schneiden.

   Die alte Fassung nahm /\{[\s\S]*\}/ — das greift vom ersten bis zum
   LETZTEN Klammerpaar im ganzen Text und schliesst alles dazwischen
   ein. Steht vor oder nach dem Objekt noch etwas mit Klammern, ist das
   Ergebnis unbrauchbar. Hier wird geklammert gezählt, damit genau das
   erste vollständige Objekt herauskommt. */
function holeJson(text: string): any | null {
  const roh = text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
  const start = roh.indexOf("{");
  if (start < 0) return null;

  let tiefe = 0, imText = false, entwertet = false;
  for (let i = start; i < roh.length; i++) {
    const z = roh[i];
    if (entwertet) { entwertet = false; continue; }
    if (z === "\\") { entwertet = true; continue; }
    if (z === '"') { imText = !imText; continue; }
    if (imText) continue;
    if (z === "{") tiefe++;
    else if (z === "}" && --tiefe === 0) {
      try { return JSON.parse(roh.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

/* HTML zu Text, ohne einen Parser von aussen zu holen. */
function htmlZuText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Listen und Zeilenumbrüche erhalten: sonst verschmilzt die ganze
    // Seite zu einem Absatz und die Struktur geht verloren.
    .replace(/<\/(li|p|div|tr|h[1-6])>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

function zaehle(d: any): number {
  const inKat = (d?.categories || []).reduce((n: number, k: any) => n + (k?.items?.length || 0), 0);
  return inKat + (d?.uncategorized?.length || 0);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const begonnen = Date.now();

  try {
    const body = await req.json().catch(() => ({}));
    const schluessel = Deno.env.get("ANTHROPIC_API_KEY");
    if (!schluessel) {
      return Response.json({ error: "ANTHROPIC_API_KEY ist nicht hinterlegt." },
        { status: 500, headers: cors });
    }

    let inhalt: unknown[];
    let quelle: string;

    if (body.image) {
      quelle = "bild";
      inhalt = [
        { type: "image", source: { type: "base64", media_type: body.mediaType || "image/jpeg", data: body.image } },
        { type: "text", text: "Gewinne die Checkliste aus diesem Bild." },
      ];
    } else if (body.pdf) {
      quelle = "pdf";
      inhalt = [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: body.pdf } },
        { type: "text", text: "Gewinne die Checkliste aus dieser PDF. Sieh jede Seite an." },
      ];
    } else if (body.text) {
      // Neu: bereits vorhandener Text, etwa aus der Zwischenablage
      quelle = "text";
      const t = String(body.text).slice(0, 40000);
      if (!t.trim()) return Response.json({ error: "Der Text ist leer." }, { status: 400, headers: cors });
      inhalt = [{ type: "text", text: "Gewinne die Checkliste aus folgendem Text:\n\n" + t }];
    } else if (body.url) {
      quelle = "url";
      let res: Response;
      try {
        res = await fetch(body.url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; ChecklistsBot/1.0)", "Accept": "text/html" },
          redirect: "follow",
          signal: AbortSignal.timeout(15000),
        });
      } catch (e) {
        return Response.json({ error: "Die Seite war nicht erreichbar." }, { status: 400, headers: cors });
      }
      if (!res.ok) {
        return Response.json({ error: `Die Seite antwortete mit ${res.status}.` },
          { status: 400, headers: cors });
      }
      const text = htmlZuText(await res.text()).slice(0, 40000);
      console.log(JSON.stringify({ schritt: "seite", zeichen: text.length }));
      if (text.length < 40) {
        return Response.json({
          error: "Auf der Seite stand kaum Text. Viele Seiten bauen ihren Inhalt erst "
               + "im Browser auf — ein Screenshot der Seite führt dann weiter.",
        }, { status: 400, headers: cors });
      }
      inhalt = [{ type: "text", text: "Gewinne die Checkliste aus folgendem Seiteninhalt:\n\n" + text }];
    } else {
      return Response.json({ error: "Es fehlt url, text, image oder pdf." },
        { status: 400, headers: cors });
    }

    const { daten, modell, abgeschnitten, tokens } = await frageKi(schluessel, inhalt);
    const anzahl = zaehle(daten);

    /* Zahlen, keine Inhalte: daraus lässt sich ein Fehler nachvollziehen,
       ohne dass fremde Listen im Protokoll landen. */
    console.log(JSON.stringify({
      schritt: "fertig", quelle, modell, anzahl, abgeschnitten, tokens,
      ms: Date.now() - begonnen,
    }));

    return Response.json({
      data: daten,
      meta: { quelle, anzahl, abgeschnitten, hinweis: daten?.note || null },
    }, { headers: cors });

  } catch (e) {
    const meldung = (e as Error)?.message || "Unbekannter Fehler";
    console.log(JSON.stringify({ schritt: "fehler", meldung, ms: Date.now() - begonnen }));
    return Response.json({ error: meldung }, { status: 500, headers: cors });
  }
});
