<script setup>
import {useUi} from "../stores/ui.js";
const ui = useUi();
</script>

<template>
  <div id="loader" :class="{show: ui.loading !== null}">
    <div class="spinner"></div>
    <div id="loaderText">{{ ui.loading }}</div>
  </div>
</template>
