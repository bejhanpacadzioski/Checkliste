<script setup>
/* Die Importseite hatte drei Schwächen:

   1. Ein leeres Ergebnis sah aus wie ein geglücktes. Die Meldung
      lautete "Vorschau erstellt — bitte prüfen", auch wenn nichts
      erkannt wurde. Jetzt sagt sie, was gefunden wurde, und warum
      nicht, wenn nichts kam.
   2. Die Vorschau war nur zum Ansehen. Wer einen falschen Eintrag sah,
      musste erst übernehmen und dann in der Checkliste aufräumen.
      Jetzt lässt sich hier streichen und umbenennen.
   3. Es gab nur Webseite und Datei. Am häufigsten hat man den Text
      aber schon — aus einer Nachricht, einer Mail, einer Notiz.       */
import {ref, computed} from "vue";
import {importiereVonUrl, importiereDatei, importiereText} from "../lib/import.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {rateSymbol} from "../lib/icons.js";
import IconPicker from "./IconPicker.vue";

const cl = useChecklists();
const ui = useUi();
const emit = defineEmits(["schliessen", "fertig"]);

const quelle = ref("datei");          // datei | url | text
const url = ref("");
const text = ref("");
const laeuft = ref(false);
const meldung = ref("");
const istFehler = ref(false);
const hinweis = ref("");
const vorschau = ref(null);
const dateiname = ref("");
const ueberZone = ref(false);
const symbolOffen = ref(false);

const anzahl = computed(() => vorschau.value
  ? vorschau.value.kategorien.reduce((n, k) => n + k.eintraege.length, 0) + vorschau.value.ohne.length
  : 0);

function groesse(bytes) {
  return bytes < 1024 * 1024
    ? Math.max(1, Math.round(bytes / 1024)) + " KB"
    : (bytes / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
}

function zeige(erg) {
  laeuft.value = false;
  hinweis.value = "";
  if (erg.fehler) {
    istFehler.value = true; meldung.value = erg.fehler; vorschau.value = null;
    return;
  }
  vorschau.value = erg.daten;
  if (!vorschau.value.icon) vorschau.value.icon = rateSymbol(vorschau.value.titel) || "";
  istFehler.value = false;

  const n = anzahl.value;
  if (!n) {
    istFehler.value = true;
    meldung.value = "Es wurde kein einziger Listeneintrag erkannt.";
    hinweis.value = erg.meta?.hinweis
      || "Vielleicht steht im Dokument Fliesstext statt einer Liste. "
       + "Bei einer PDF aus einem Scan hilft manchmal ein Screenshot der Seite.";
  } else if (erg.meta?.abgeschnitten) {
    meldung.value = n + " Einträge erkannt — die Liste war aber länger.";
    hinweis.value = "Die Auswertung musste abbrechen. Prüfe, ob am Ende etwas fehlt.";
  } else {
    meldung.value = n + (n === 1 ? " Eintrag" : " Einträge") + " erkannt. Bitte prüfen.";
  }
}

async function vonUrl() {
  const u = url.value.trim();
  if (!u) return;
  starte("Die Seite wird gelesen…");
  zeige(await importiereVonUrl(u));
}

async function vonText() {
  const t = text.value.trim();
  if (!t) return;
  starte("Der Text wird ausgewertet…");
  zeige(await importiereText(t));
}

function starte(was) {
  laeuft.value = true; istFehler.value = false; hinweis.value = ""; meldung.value = was;
}

async function nimmDatei(f) {
  if (!f) return;
  dateiname.value = f.name + " · " + groesse(f.size);
  starte((/\.pdf$/i.test(f.name) ? "Die PDF" : "Das Bild") + " wird gelesen…");
  zeige(await importiereDatei(f));
}

async function vonDatei(ev) {
  await nimmDatei(ev.target.files?.[0]);
  ev.target.value = "";          // dieselbe Datei soll erneut wählbar sein
}

async function fallenlassen(ev) {
  ueberZone.value = false;
  await nimmDatei(ev.dataTransfer?.files?.[0]);
}

/* ── Vorschau bearbeiten ───────────────────────────────────────────── */
function streicheEintrag(kat, i) {
  (kat ? kat.eintraege : vorschau.value.ohne).splice(i, 1);
}
function streicheKategorie(i) {
  const k = vorschau.value.kategorien[i];
  // Die Einträge nicht mitnehmen — nur die Gruppierung auflösen
  vorschau.value.ohne.push(...k.eintraege);
  vorschau.value.kategorien.splice(i, 1);
}
function zurueck() {
  vorschau.value = null; meldung.value = ""; hinweis.value = ""; istFehler.value = false;
}

async function uebernehmen() {
  ui.zeigeLader("Checkliste wird angelegt…");
  const id = await cl.erstelleAusStruktur(vorschau.value);
  ui.schliesseLader();
  if (!id) { istFehler.value = true; meldung.value = "Die Checkliste konnte nicht angelegt werden."; return; }
  ui.zeigeToast("Importiert");
  emit("fertig", id);
}
</script>

<template>
  <div class="imp">
    <div class="imp-kopf">
      <button class="btn-icon" aria-label="Schliessen" @click="emit('schliessen')">✕</button>
      <h3>Checkliste importieren</h3>
    </div>

    <!-- ── Quelle wählen ── -->
    <template v-if="!vorschau">
      <p class="imp-sub">
        Aus einer Datei, einer Webseite oder einem Text. Du siehst das Ergebnis
        zuerst als Vorschau und kannst es dort noch ändern.
      </p>

      <div class="imp-tabs" role="tablist">
        <button v-for="[wert, beschriftung] in [['datei','Datei'],['url','Webseite'],['text','Text']]"
                :key="wert" role="tab" :aria-selected="quelle === wert"
                :class="{an: quelle === wert}" :disabled="laeuft"
                @click="quelle = wert">{{ beschriftung }}</button>
      </div>

      <!-- Datei -->
      <div v-if="quelle === 'datei'">
        <label class="imp-zone" :class="{drueber: ueberZone, aus: laeuft}"
               @dragover.prevent="ueberZone = true"
               @dragleave.prevent="ueberZone = false"
               @drop.prevent="fallenlassen">
          <input type="file" accept="image/*,application/pdf" :disabled="laeuft" @change="vonDatei">
          <strong>{{ dateiname || 'Datei hierher ziehen oder wählen' }}</strong>
          <span>PDF oder Bild, bis 8 MB</span>
        </label>
      </div>

      <!-- Webseite -->
      <form v-else-if="quelle === 'url'" @submit.prevent="vonUrl">
        <div class="imp-zeile">
          <input v-model="url" type="url" inputmode="url" placeholder="https://…" :disabled="laeuft">
          <button class="btn btn-primary btn-sm" type="submit" :disabled="laeuft || !url.trim()">Lesen</button>
        </div>
        <p class="imp-klein">
          Seiten, die ihren Inhalt erst im Browser aufbauen, liefern oft nichts.
          Dann führt ein Screenshot weiter.
        </p>
      </form>

      <!-- Text -->
      <div v-else>
        <textarea v-model="text" class="imp-text" rows="7" :disabled="laeuft"
                  placeholder="Text einfügen — aus einer Nachricht, einer Mail, einer Notiz…"></textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:8px"
                :disabled="laeuft || !text.trim()" @click="vonText">Auswerten</button>
      </div>
    </template>

    <div v-if="meldung" class="imp-msg" :class="{fehler: istFehler}">
      <span v-if="laeuft" class="spinner spinner-sm"></span>{{ meldung }}
    </div>
    <p v-if="hinweis" class="imp-klein imp-hinweis">{{ hinweis }}</p>

    <!-- ── Vorschau, bearbeitbar ── -->
    <template v-if="vorschau">
      <div class="imp-titelzeile">
        <button class="imp-symbol" :class="{leer: !vorschau.icon}" type="button"
                title="Symbol wählen" @click="symbolOffen = true">
          {{ vorschau.icon || '☺' }}
        </button>
        <input v-model="vorschau.titel" class="imp-titel" aria-label="Titel der Checkliste">
      </div>

      <div class="imp-vorschau">
        <div v-for="(k, ki) in vorschau.kategorien" :key="'k' + ki">
          <div class="imp-kat">
            <input v-model="k.titel" class="imp-kat-feld" :aria-label="'Kategorie ' + (ki + 1)">
            <button class="imp-weg" :title="'Kategorie „' + k.titel + '“ auflösen'"
                    @click="streicheKategorie(ki)">Gruppe auflösen</button>
          </div>
          <div v-for="(e, i) in k.eintraege" :key="i" class="imp-eintrag">
            <span>{{ e }}</span>
            <button class="imp-weg" :aria-label="'„' + e + '“ streichen'"
                    @click="streicheEintrag(k, i)">✕</button>
          </div>
          <div v-if="!k.eintraege.length" class="imp-leer-kat">keine Einträge mehr</div>
        </div>

        <template v-if="vorschau.ohne.length">
          <div class="imp-kat"><span class="imp-kat-feld fest">Ohne Kategorie</span></div>
          <div v-for="(e, i) in vorschau.ohne" :key="'o' + i" class="imp-eintrag">
            <span>{{ e }}</span>
            <button class="imp-weg" :aria-label="'„' + e + '“ streichen'"
                    @click="streicheEintrag(null, i)">✕</button>
          </div>
        </template>

        <div v-if="!anzahl" class="imp-leer-kat">
          Keine Einträge. Du kannst die Checkliste trotzdem leer anlegen.
        </div>
      </div>

      <div class="imp-fuss">
        <button class="btn btn-ghost btn-sm" @click="zurueck">Andere Quelle</button>
        <button class="btn btn-primary" @click="uebernehmen">
          {{ anzahl ? 'Checkliste mit ' + anzahl + ' Einträgen anlegen' : 'Leere Checkliste anlegen' }}
        </button>
      </div>
    </template>

    <div v-if="symbolOffen" class="imp-symfenster">
      <IconPicker :aktuell="vorschau?.icon || ''"
                  @waehlen="z => { vorschau.icon = z; symbolOffen = false; }"
                  @schliessen="symbolOffen = false" />
    </div>
  </div>
</template>

<style scoped>
.imp{padding:20px;position:relative}
.imp-kopf{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.imp-kopf h3{font-size:18px;font-weight:700;margin:0}
.imp-sub{color:var(--muted);font-size:13px;line-height:1.55;margin:0 0 16px}
.imp-klein{color:var(--muted);font-size:12px;line-height:1.5;margin:8px 0 0}
.imp-hinweis{padding:9px 11px;border-radius:9px;background:var(--bg);border:1px solid var(--border)}

.imp-tabs{display:flex;gap:4px;padding:3px;background:var(--bg);border:1px solid var(--border);
  border-radius:11px;margin-bottom:14px}
.imp-tabs button{flex:1;padding:7px 10px;border:none;border-radius:8px;background:none;
  color:var(--muted);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.imp-tabs button.an{background:var(--surface);color:var(--text);box-shadow:var(--shadow)}

.imp-zone{display:flex;flex-direction:column;align-items:center;gap:4px;padding:26px 16px;
  border:1.5px dashed var(--border);border-radius:var(--r);cursor:pointer;text-align:center;
  transition:border-color .15s,background .15s}
.imp-zone:hover,.imp-zone.drueber{border-color:var(--accent);background:rgba(var(--accent-schatten),.06)}
.imp-zone.aus{opacity:.55;pointer-events:none}
.imp-zone input{display:none}
.imp-zone strong{font-size:14px;font-weight:650}
.imp-zone span{font-size:12px;color:var(--muted)}

.imp-zeile{display:flex;gap:8px}
.imp-zeile input{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--border);
  border-radius:10px;background:var(--bg);color:var(--text);font:inherit;font-size:14px}
.imp-text{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;
  background:var(--bg);color:var(--text);font:inherit;font-size:14px;resize:vertical}

.imp-msg{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;color:var(--muted)}
.imp-msg.fehler{color:var(--danger)}

.imp-titelzeile{display:flex;gap:8px;align-items:center;margin-top:14px}
.imp-symbol{width:42px;height:42px;flex-shrink:0;font-size:21px;line-height:1;border-radius:10px;
  border:1px solid var(--border);background:var(--bg);cursor:pointer}
.imp-symbol.leer{border-color:transparent;opacity:.45}
.imp-titel{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--border);border-radius:10px;
  background:var(--surface);color:var(--text);font:inherit;font-size:15px;font-weight:650}

.imp-vorschau{margin-top:10px;padding:12px 14px;border:1px solid var(--border);
  border-radius:var(--r);background:var(--bg);max-height:300px;overflow:auto}
.imp-kat{display:flex;align-items:center;gap:8px;margin:10px 0 4px}
.imp-kat-feld{flex:1;min-width:0;padding:4px 7px;border:1px solid transparent;border-radius:7px;
  background:none;color:var(--text);font:inherit;font-size:13px;font-weight:700}
.imp-kat-feld:hover,.imp-kat-feld:focus{border-color:var(--border);background:var(--surface);outline:none}
.imp-kat-feld.fest{padding:4px 7px}
.imp-eintrag{display:flex;align-items:center;gap:8px;padding:3px 0 3px 10px;
  color:var(--muted);font-size:13px}
.imp-eintrag span{flex:1;min-width:0}
.imp-weg{border:none;background:none;color:var(--muted);cursor:pointer;font:inherit;font-size:12px;
  padding:2px 6px;border-radius:6px;flex-shrink:0}
.imp-weg:hover{color:var(--danger);background:rgba(239,68,68,.1)}
.imp-leer-kat{padding:4px 0 4px 10px;font-size:12px;color:var(--muted);font-style:italic}

.imp-fuss{display:flex;gap:8px;align-items:center;margin-top:12px}
.imp-fuss .btn-primary{flex:1}

.imp-symfenster{position:absolute;inset:0;background:var(--surface);border-radius:var(--r);
  z-index:5;overflow:auto}
</style>
