<script setup>
import {useUi} from "../stores/ui.js";
const ui = useUi();
</script>

<template>
  <div id="toast" :class="{show: !!ui.toast, 'with-action': !!ui.toast?.aktion}">
    <template v-if="ui.toast">
      <span>{{ ui.toast.text }}</span>
      <button v-if="ui.toast.aktion" class="toast-action" type="button" @click="ui.toast.aktion.fn()">
        {{ ui.toast.aktion.label }}
      </button>
    </template>
  </div>
</template>
