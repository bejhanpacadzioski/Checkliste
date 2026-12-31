<script setup>
import {onMounted} from "vue";
import {useTemplates} from "../stores/templates.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";

const tpl = useTemplates();
const cl = useChecklists();
const ui = useUi();

onMounted(() => tpl.lade());

async function erstelle(t) {
  ui.zeigeLader("Erstelle Checkliste…");
  const neu = await tpl.erstelleCheckliste(t);
  ui.schliesseLader();
  if (neu) { ui.zeigeToast("Checkliste erstellt"); cl.oeffne(neu.id); }
  else ui.zeigeToast("Konnte nicht erstellt werden");
}

async function loesche(t) {
  const ok = await ui.frage({titel: "Vorlage löschen?", sub: "„" + t.title + "“ wird entfernt.", confirmLabel: "Löschen", danger: true});
  if (ok) { await tpl.loesche(t.id); ui.zeigeToast("Vorlage gelöscht"); }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div><h1 class="page-title">Vorlagen</h1><p class="page-sub">Baupläne für neue Checklisten</p></div>
    </div>

    <div v-if="tpl.laedt" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <template v-else>
      <div v-if="!tpl.liste.length" class="empty-state">
        <div class="empty-icon">📂</div>
        <div class="empty-title">Noch keine Vorlagen</div>
        <div class="empty-sub">Speichere eine Checkliste als Vorlage, um sie wiederzuverwenden.</div>
      </div>

      <template v-else>
        <section v-for="gruppe in [
            {titel: 'Standardvorlagen', liste: tpl.global, eigen: false},
            {titel: 'Meine Vorlagen', liste: tpl.eigene, eigen: true}
          ]" :key="gruppe.titel">
          <template v-if="gruppe.liste.length">
            <div class="tpl-section-title"><span>{{ gruppe.titel }}</span></div>
            <div class="tpl-grid">
              <div v-for="t in gruppe.liste" :key="t.id" class="tpl-card">
                <div class="tpl-card-head">
                  <span class="tpl-icon">{{ t.icon || '📂' }}</span>
                  <span class="tpl-name">{{ t.title }}</span>
                </div>
                <div class="tpl-desc">{{ t.description || '' }}</div>
                <div class="tpl-actions">
                  <button class="btn btn-primary btn-sm" @click="erstelle(t)">Checkliste erstellen</button>
                  <button v-if="gruppe.eigen" class="btn btn-ghost btn-sm" @click="loesche(t)">Löschen</button>
                </div>
              </div>
            </div>
          </template>
        </section>
      </template>
    </template>
  </div>
</template>
