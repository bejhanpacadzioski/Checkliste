<script setup>
/* Die vollständige Liste wiegt 186 KB und wird deshalb erst geladen,
   wenn dieses Fenster aufgeht. Bis sie da ist, zeigt die Auswahl die
   gepflegten rund 280 Zeichen — das ist in aller Regel schneller da,
   als jemand das erste Zeichen tippt, und nie eine leere Fläche. */
import {ref, computed, onMounted} from "vue";
import {sucheSymbole, GRUPPEN, SYMBOLE, ladeAlleSymbole} from "../lib/icons.js";

defineProps({aktuell: {type: String, default: ""}});
const emit = defineEmits(["waehlen", "schliessen"]);

const suche = ref("");
const alle = ref(null);          // {liste, gruppen} — sobald geladen
const laedt = ref(true);

onMounted(async () => {
  try { alle.value = await ladeAlleSymbole(); }
  catch { /* bleibt bei den gepflegten */ }
  laedt.value = false;
});

const quelle = computed(() => alle.value ? alle.value.liste : SYMBOLE);
const treffer = computed(() => sucheSymbole(suche.value, quelle.value));

/* Ohne Suche nach Gruppen gegliedert — zweitausend Zeichen in einem
   Raster findet niemand. Sobald getippt wird, zählt nur die Liste. */
const gruppen = computed(() => {
  if (suche.value.trim()) return null;
  return alle.value ? alle.value.gruppen : GRUPPEN;
});

const anzahl = computed(() => quelle.value.length);

/* Je Gruppe zunächst nur ein Anriss. Alle 1923 Zeichen auf einmal sind
   rund 1900 Schaltflächen im Baum — das merkt man auf dem Telefon beim
   Öffnen. Wer mehr will, klappt die Gruppe auf. */
const PRO_GRUPPE = 56;
const offen = ref(new Set());
function klappAuf(name) { offen.value = new Set([...offen.value, name]); }
function anriss(name, liste) {
  return offen.value.has(name) ? liste : liste.slice(0, PRO_GRUPPE);
}
</script>

<template>
  <div class="ip">
    <div class="ip-kopf">
      <h3>Symbol wählen</h3>
      <button class="btn-plain" @click="emit('schliessen')">Schliessen</button>
    </div>
    <input v-model="suche" class="ip-suche"
           :placeholder="'Suchen auf Deutsch oder Englisch — bosnien, yoga, food…'"
           aria-label="Symbol suchen">
    <p class="ip-zahl">
      <span v-if="laedt" class="spinner spinner-sm"></span>
      {{ suche.trim() ? treffer.length + ' von ' + anzahl : anzahl + ' Symbole' }}
    </p>
    <div v-if="!treffer.length" class="ip-leer">
      Kein Symbol gefunden. Die Suche versteht Deutsch und Englisch.
    </div>
    <div v-else-if="gruppen" class="ip-rollen">
      <section v-for="[name, liste] in gruppen" :key="name">
        <h4 class="ip-gruppe">{{ name }} <span>{{ liste.length }}</span></h4>
        <div class="ip-raster">
          <button v-for="[zeichen, de, en] in anriss(name, liste)" :key="zeichen" type="button"
                  :class="{an: zeichen === aktuell}" :title="de.split(' ')[0] + ' · ' + en.split(' ')[0]"
                  @click="emit('waehlen', zeichen)">{{ zeichen }}</button>
        </div>
        <button v-if="liste.length > PRO_GRUPPE && !offen.has(name)" class="ip-mehr"
                type="button" @click="klappAuf(name)">
          alle {{ liste.length }} zeigen
        </button>
      </section>
    </div>
    <div v-else class="ip-raster ip-raster-roll">
      <button v-for="[zeichen, de, en] in treffer" :key="zeichen" type="button"
              :class="{an: zeichen === aktuell}" :title="de.split(' ')[0] + ' · ' + en.split(' ')[0]"
              @click="emit('waehlen', zeichen)">{{ zeichen }}</button>
    </div>
  </div>
</template>

<style scoped>
.ip{padding:18px}
.ip-kopf{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.ip-kopf h3{font-size:17px;font-weight:700;margin:0}
.ip-suche{width:100%;padding:9px 11px;margin-bottom:12px;border:1px solid var(--border);
  border-radius:10px;background:var(--bg);color:var(--text);font:inherit;font-size:14px}
.ip-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:6px}
.ip-raster-roll{max-height:340px;overflow:auto}
.ip-rollen{max-height:340px;overflow:auto}
.ip-gruppe{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;
  color:var(--muted);margin:14px 0 7px}
.ip-rollen section:first-child .ip-gruppe{margin-top:0}
.ip-raster button{font-size:23px;line-height:1;padding:8px;border-radius:10px;
  border:1px solid var(--border);background:var(--bg);cursor:pointer;
  transition:border-color .15s,background .15s}
.ip-raster button:hover{border-color:var(--accent)}
.ip-raster button.an{border-color:var(--accent);background:rgba(var(--accent-schatten),.12)}
.ip-leer{color:var(--muted);font-size:13px;padding:18px 0;text-align:center}
.ip-zahl{display:flex;align-items:center;gap:7px;margin:-6px 0 10px;
  font-size:12px;color:var(--muted)}
.ip-gruppe span{font-weight:600;opacity:.6;letter-spacing:0}
.ip-mehr{margin-top:8px;padding:5px 10px;border:1px solid var(--border);border-radius:8px;
  background:none;color:var(--muted);font:inherit;font-size:12px;cursor:pointer}
.ip-mehr:hover{border-color:var(--accent);color:var(--text)}
</style>
