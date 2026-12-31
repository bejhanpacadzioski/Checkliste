<script setup>
import {ref, nextTick} from "vue";
import {focusAtClick} from "../lib/caret.js";

/* Text, der sich an Ort und Stelle bearbeiten lässt. Beim Anklicken
   erscheint ein Eingabefeld und der Cursor steht dort, wo geklickt
   wurde — nicht der ganze Text markiert, wie es die frühere Fassung
   tat. Enter oder Verlassen speichert, Escape verwirft. */
const props = defineProps({
  modelValue: {type: String, default: ""},
  klasse: {type: String, default: ""},
  aktiv: {type: Boolean, default: true}
});
const emit = defineEmits(["update:modelValue", "speichern"]);

const bearbeitet = ref(false);
const entwurf = ref("");
const feld = ref(null);

async function starte(ev) {
  if (!props.aktiv) return;
  entwurf.value = props.modelValue;
  bearbeitet.value = true;
  await nextTick();
  focusAtClick(feld.value, ev);
}

function speichere() {
  if (!bearbeitet.value) return;
  bearbeitet.value = false;
  const neu = entwurf.value.trim();
  if (neu && neu !== props.modelValue) {
    emit("update:modelValue", neu);
    emit("speichern", neu);
  }
}
function verwirf() { bearbeitet.value = false; }
</script>

<template>
  <input v-if="bearbeitet" ref="feld" v-model="entwurf" :class="klasse" type="text"
         @blur="speichere" @keydown.enter.prevent="speichere" @keydown.esc.prevent="verwirf">
  <span v-else :class="klasse" :style="aktiv ? 'cursor:text' : ''" @click="starte">{{ modelValue }}</span>
</template>
