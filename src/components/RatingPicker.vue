<script setup>
import {ref} from "vue";

/* Note 1 bis 6 wie im Schweizer Schulsystem: 6 ist die beste. */
const props = defineProps({vorhanden: {type: Object, default: null}});
const emit = defineEmits(["abbrechen", "speichern"]);

const note = ref(props.vorhanden?.rating || 0);
const kommentar = ref(props.vorhanden?.comment || "");
</script>

<template>
  <div class="rp">
    <h3>{{ vorhanden ? 'Bewertung ändern' : 'Angebot bewerten' }}</h3>
    <p class="rp-sub">Note 1 = schlecht, Note 6 = sehr gut</p>

    <div class="sterne" role="radiogroup" aria-label="Note">
      <button v-for="n in 6" :key="n" type="button" role="radio"
              :aria-checked="note === n" :aria-label="'Note ' + n"
              :class="{an: n <= note}" @click="note = n">{{ n <= note ? '★' : '☆' }}</button>
    </div>
    <div class="rp-note">{{ note ? 'Note ' + note + ' von 6' : 'Noch keine Note' }}</div>

    <label>Kommentar (optional)<input v-model="kommentar" maxlength="300"></label>

    <div class="rp-knoepfe">
      <button class="btn btn-ghost btn-sm" @click="emit('abbrechen')">Abbrechen</button>
      <button class="btn btn-primary btn-sm" :disabled="!note"
              @click="emit('speichern', {note, kommentar: kommentar.trim()})">Speichern</button>
    </div>
  </div>
</template>

<style scoped>
.rp{padding:20px;display:flex;flex-direction:column;gap:10px}
.rp h3{font-size:18px;font-weight:700;margin:0}
.rp-sub{font-size:13px;color:var(--muted);margin:0}
.sterne{display:flex;gap:4px}
.sterne button{background:none;border:none;font-size:30px;line-height:1;cursor:pointer;
  color:var(--border);padding:0 2px;transition:color .12s,transform .12s}
.sterne button.an{color:#f59e0b}
.sterne button:hover{transform:scale(1.12)}
.rp-note{font-size:13px;color:var(--muted)}
label{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
label input{display:block;width:100%;margin-top:5px;padding:9px 11px;border:1px solid var(--border);
  border-radius:9px;background:var(--bg);color:var(--text);font:inherit;font-size:14px;
  text-transform:none;letter-spacing:normal;font-weight:400}
.rp-knoepfe{display:flex;gap:8px;justify-content:flex-end;margin-top:4px}
</style>
