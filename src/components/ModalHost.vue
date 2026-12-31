<script setup>
import {ref, watch, nextTick} from "vue";
import {useUi} from "../stores/ui.js";

const ui = useUi();
const eingabe = ref("");
const feld = ref(null);
const ersteWahl = ref(null);

watch(() => ui.modal, async m => {
  if (!m) return;
  eingabe.value = m.input?.value || "";
  await nextTick();
  if (m.art === "input") feld.value?.focus();
  if (m.art === "choice") ersteWahl.value?.focus();
});

function bestaetige() {
  ui._antwort(ui.modal?.art === "input" ? eingabe.value.trim() : true);
}
function abbrechen() { ui._antwort(null); }

function taste(e) {
  if (e.key === "Escape") abbrechen();
  if (e.key === "Enter" && ui.modal?.art === "input") bestaetige();
}
</script>

<template>
  <div id="modalOverlay" :class="{open: !!ui.modal}" @keydown="taste">
    <div class="modal-box" v-if="ui.modal">
      <div class="modal-title">{{ ui.modal.titel }}</div>
      <div class="modal-sub" v-if="ui.modal.sub">{{ ui.modal.sub }}</div>

      <!-- Auswahl zwischen gleichwertigen Wegen. Hier gibt es bewusst
           keinen OK-Knopf: sonst müsste "Abbrechen" die zweite
           Möglichkeit tragen statt den Abbruch. -->
      <div id="modalChoices" v-if="ui.modal.art === 'choice'">
        <button v-for="(o, i) in ui.modal.options" :key="o.value"
                :ref="el => { if (i === 0) ersteWahl = el }"
                type="button" class="choice-btn" @click="ui._antwort(o.value)">
          <b>{{ o.label }}</b>
          <span v-if="o.desc">{{ o.desc }}</span>
        </button>
      </div>

      <div class="form-group" v-if="ui.modal.art === 'input'">
        <label>{{ ui.modal.input?.label || "Wert" }}</label>
        <!-- typ="password" verdeckt die Eingabe; der Browser darf ein so
             gesetztes Passwort nicht als eigenes Anmeldekennwort merken. -->
        <input ref="feld" v-model="eingabe"
               :type="ui.modal.input?.typ || 'text'"
               :autocomplete="ui.modal.input?.typ === 'password' ? 'new-password' : 'off'"
               :placeholder="ui.modal.input?.placeholder || ''" @keydown="taste">
      </div>

      <div class="modal-actions">
        <button class="btn btn-ghost btn-sm" @click="abbrechen">Abbrechen</button>
        <button v-if="ui.modal.art !== 'choice'"
                class="btn btn-sm" :class="ui.modal.danger ? 'btn-danger' : 'btn-primary'"
                @click="bestaetige">{{ ui.modal.confirmLabel }}</button>
      </div>
    </div>
  </div>
</template>
