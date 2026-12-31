<script setup>
import {computed} from "vue";
const props = defineProps({pct: {type: Number, default: 0}});
const R = 20, U = 2 * Math.PI * R;
const offset = computed(() => U - (props.pct / 100) * U);
/* Petrol, solange etwas offen ist; bei 100% Grün — das ist die
   einzige Stelle, an der Grün vorkommt, und sagt dort „fertig“.
   Über Variablen, damit der Dunkelmodus eigene Töne bekommt. */
const farbe = computed(() => props.pct === 100 ? "var(--success)" : "var(--mess)");
const spur  = computed(() => props.pct === 100 ? "rgba(34,197,94,.22)" : "var(--mess-spur)");
</script>

<template>
  <svg width="52" height="52" viewBox="0 0 48 48">
    <circle cx="24" cy="24" :r="R" fill="none" :stroke="spur" stroke-width="4"/>
    <circle cx="24" cy="24" :r="R" fill="none" :stroke="farbe" stroke-width="4"
            :stroke-dasharray="U.toFixed(2)" :stroke-dashoffset="offset.toFixed(2)"
            stroke-linecap="round" transform="rotate(-90 24 24)"/>
    <text x="24" y="28" text-anchor="middle" font-size="11" font-weight="700"
          :fill="farbe" font-family="Inter,sans-serif">{{ pct }}%</text>
  </svg>
</template>
