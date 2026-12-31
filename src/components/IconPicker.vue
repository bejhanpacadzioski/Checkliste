<script setup>
import {ref, computed} from "vue";
import {sucheSymbole, GRUPPEN} from "../lib/icons.js";

defineProps({aktuell: {type: String, default: ""}});
const emit = defineEmits(["waehlen", "schliessen"]);

const suche = ref("");
const treffer = computed(() => sucheSymbole(suche.value));

/* Ohne Suche nach Gruppen gegliedert — 195 Zeichen in einem Raster
   findet niemand. Sobald getippt wird, zählt nur noch die Trefferliste. */
const gruppen = computed(() => {
  if (suche.value.trim()) return null;
  return GRUPPEN;
});
</script>

<template>
  <div class="ip">
    <div class="ip-kopf">
      <h3>Symbol wählen</h3>
      <button class="btn-plain" @click="emit('schliessen')">Schliessen</button>
    </div>
    <input v-model="suche" class="ip-suche"
           placeholder="Suchen auf Deutsch oder Englisch — reise, travel, einkauf, food…"
           aria-label="Symbol suchen">
    <div v-if="!treffer.length" class="ip-leer">
      Kein Symbol gefunden. Die Suche versteht Deutsch und Englisch.
    </div>
    <div v-else-if="gruppen" class="ip-rollen">
      <section v-for="[name, liste] in gruppen" :key="name">
        <h4 class="ip-gruppe">{{ name }}</h4>
        <div class="ip-raster">
          <button v-for="[zeichen, de, en] in liste" :key="zeichen" type="button"
                  :class="{an: zeichen === aktuell}" :title="de.split(' ')[0] + ' · ' + en.split(' ')[0]"
                  @click="emit('waehlen', zeichen)">{{ zeichen }}</button>
        </div>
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
</style>
