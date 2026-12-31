<script setup>
import {ref, computed} from "vue";
import {sucheSymbole} from "../lib/icons.js";

defineProps({aktuell: {type: String, default: ""}});
const emit = defineEmits(["waehlen", "schliessen"]);

const suche = ref("");
const treffer = computed(() => sucheSymbole(suche.value));
</script>

<template>
  <div class="ip">
    <div class="ip-kopf">
      <h3>Symbol wählen</h3>
      <button class="btn-plain" @click="emit('schliessen')">Schliessen</button>
    </div>
    <input v-model="suche" class="ip-suche" placeholder="Suchen, z.B. reise, einkauf, sport…"
           aria-label="Symbol suchen">
    <div v-if="!treffer.length" class="ip-leer">Kein Symbol gefunden.</div>
    <div v-else class="ip-raster">
      <button v-for="[zeichen] in treffer" :key="zeichen" type="button"
              :class="{an: zeichen === aktuell}" :title="zeichen"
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
.ip-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:6px;
  max-height:340px;overflow:auto}
.ip-raster button{font-size:23px;line-height:1;padding:8px;border-radius:10px;
  border:1px solid var(--border);background:var(--bg);cursor:pointer;
  transition:border-color .15s,background .15s}
.ip-raster button:hover{border-color:var(--accent)}
.ip-raster button.an{border-color:var(--accent);background:rgba(99,102,241,.12)}
.ip-leer{color:var(--muted);font-size:13px;padding:18px 0;text-align:center}
</style>
