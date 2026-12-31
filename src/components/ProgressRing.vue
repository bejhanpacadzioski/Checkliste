<script setup>
import {computed} from "vue";
const props = defineProps({pct: {type: Number, default: 0}});
const R = 20, U = 2 * Math.PI * R;
const offset = computed(() => U - (props.pct / 100) * U);
const farbe = computed(() => props.pct === 100 ? "#22c55e" : "#6366f1");
const spur = computed(() => props.pct === 100 ? "rgba(34,197,94,.2)" : "#e2e8f0");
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
