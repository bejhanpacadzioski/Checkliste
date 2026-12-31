<script setup>
import {useUi} from "../stores/ui.js";
const ui = useUi();
</script>

<!-- Fehlgeschlagenes Speichern darf nicht untergehen: anders als ein
     kurzer Hinweis bleibt diese Leiste stehen, bis sie weggeklickt wird. -->
<template>
  <div id="saveAlert" role="alert" :class="{show: !!ui.saveAlert}">
    <span>{{ ui.saveAlert }}</span>
    <button type="button" @click="$emit('reload')">Neu laden</button>
    <button id="saveAlertClose" type="button" aria-label="Meldung schliessen" @click="ui.schliesseSaveAlert()">&times;</button>
  </div>
</template>
