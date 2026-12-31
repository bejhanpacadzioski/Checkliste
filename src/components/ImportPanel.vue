<script setup>
import {ref, computed} from "vue";
import {importiereVonUrl, importiereDatei} from "../lib/import.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";

const cl = useChecklists();
const ui = useUi();
const emit = defineEmits(["schliessen", "fertig"]);

const url = ref("");
const laeuft = ref(false);
const meldung = ref("");
const istFehler = ref(false);
const vorschau = ref(null);
const datei = ref(null);

const anzahl = computed(() => vorschau.value
  ? vorschau.value.kategorien.reduce((n, k) => n + k.eintraege.length, 0) + vorschau.value.ohne.length
  : 0);

function zeige(erg) {
  laeuft.value = false;
  if (erg.fehler) { istFehler.value = true; meldung.value = erg.fehler; return; }
  vorschau.value = erg.daten;
  istFehler.value = false;
  meldung.value = "Vorschau erstellt — bitte prüfen.";
}

async function vonUrl() {
  if (!url.value.trim()) return;
  laeuft.value = true; istFehler.value = false; meldung.value = "Seite wird gelesen…";
  zeige(await importiereVonUrl(url.value.trim()));
}

async function vonDatei(ev) {
  const f = ev.target.files?.[0];
  if (!f) return;
  datei.value = f.name;
  laeuft.value = true; istFehler.value = false;
  meldung.value = /\.pdf$/i.test(f.name) ? "PDF wird gelesen…" : "Bild wird gelesen…";
  zeige(await importiereDatei(f));
  ev.target.value = "";      // dieselbe Datei soll erneut wählbar sein
}

async function uebernehmen() {
  ui.zeigeLader("Erstelle Checkliste…");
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
    <p class="imp-sub">
      Aus einer Webseite, einem Screenshot oder einer PDF. Du siehst das Ergebnis
      als Vorschau und entscheidest dann, ob es übernommen wird.
    </p>

    <form class="imp-url" @submit.prevent="vonUrl">
      <label class="lbl">Webseite</label>
      <div style="display:flex;gap:8px">
        <input v-model="url" type="url" inputmode="url" placeholder="https://…" :disabled="laeuft">
        <button class="btn btn-primary btn-sm" type="submit" :disabled="laeuft || !url.trim()">Lesen</button>
      </div>
    </form>

    <label class="lbl" style="margin-top:14px">Screenshot oder PDF</label>
    <label class="imp-datei">
      <input type="file" accept="image/*,application/pdf" :disabled="laeuft" @change="vonDatei">
      <span>{{ datei || 'Datei wählen…' }}</span>
    </label>

    <div v-if="meldung" class="imp-msg" :class="{fehler: istFehler}">
      <span v-if="laeuft" class="spinner spinner-sm"></span>{{ meldung }}
    </div>

    <template v-if="vorschau">
      <div class="imp-vorschau">
        <div class="lbl" style="margin-bottom:6px">Vorschau · {{ anzahl }} Einträge</div>
        <input v-model="vorschau.titel" class="imp-titel" aria-label="Titel">
        <template v-for="k in vorschau.kategorien" :key="k.titel">
          <div class="imp-kat">{{ k.titel }}</div>
          <div v-for="(e, i) in k.eintraege" :key="i" class="imp-eintrag">• {{ e }}</div>
        </template>
        <template v-if="vorschau.ohne.length">
          <div class="imp-kat">Ohne Kategorie</div>
          <div v-for="(e, i) in vorschau.ohne" :key="'o' + i" class="imp-eintrag">• {{ e }}</div>
        </template>
        <div v-if="!anzahl" class="imp-eintrag">
          Keine Einträge erkannt — du kannst die Checkliste trotzdem leer erstellen.
        </div>
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:12px" @click="uebernehmen">
        Checkliste erstellen
      </button>
    </template>
  </div>
</template>

<style scoped>
.imp{padding:20px}
.imp-kopf{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.imp-kopf h3{font-size:18px;font-weight:700;margin:0}
.imp-sub{color:var(--muted);font-size:13px;line-height:1.55;margin:0 0 18px}
.lbl{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;
  color:var(--muted);margin-bottom:6px}
.imp-url input{flex:1;padding:10px 12px;border:1px solid var(--border);border-radius:10px;
  background:var(--bg);color:var(--text);font:inherit;font-size:14px;min-width:0}
.imp-datei{display:block;padding:10px 12px;border:1px dashed var(--border);border-radius:10px;
  color:var(--muted);font-size:14px;cursor:pointer}
.imp-datei input{display:none}
.imp-msg{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;color:var(--muted)}
.imp-msg.fehler{color:var(--danger)}
.imp-vorschau{margin-top:16px;padding:14px;border:1px solid var(--border);border-radius:var(--r);
  background:var(--bg);max-height:320px;overflow:auto}
.imp-titel{width:100%;padding:8px 10px;margin-bottom:10px;border:1px solid var(--border);
  border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-weight:650}
.imp-kat{font-weight:700;font-size:13px;margin:8px 0 3px}
.imp-eintrag{padding:2px 0 2px 10px;color:var(--muted);font-size:13px}
</style>
