<script setup>
import {ref, onMounted} from "vue";
import {useTemplates} from "../stores/templates.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import InlineEdit from "../components/InlineEdit.vue";
import NavIcon from "../components/NavIcon.vue";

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

async function neueVorlage() {
  const titel = await ui.frageText({
    titel: "Neue Vorlage",
    sub: "Eine leere Vorlage, die du anschliessend füllst.",
    input: {label: "Name", placeholder: "z.B. Wochenendtrip"}
  });
  if (!titel) return;
  const neu = await tpl.erstelleLeer(titel);
  if (neu) tpl.oeffne(neu); else ui.zeigeToast("Vorlage konnte nicht erstellt werden");
}

async function neueKategorie() {
  const titel = await ui.frageText({titel: "Neue Kategorie", input: {label: "Name"}});
  if (titel && !await tpl.neueKategorie(titel)) ui.zeigeToast("Kategorie konnte nicht angelegt werden");
}

async function loescheKategorie(k) {
  const ok = await ui.frage({
    titel: "Kategorie löschen?",
    sub: "„" + k.title + "“ und " + k.eintraege.length + " Eintrag" +
         (k.eintraege.length === 1 ? "" : "e") + " werden entfernt.",
    confirmLabel: "Löschen", danger: true
  });
  if (ok && !await tpl.loescheKategorie(k)) ui.zeigeToast("Löschen fehlgeschlagen");
}

const neuerText = ref({});
async function eintragHinzu(k) {
  const t = (neuerText.value[k.id] || "").trim();
  if (!t) return;
  neuerText.value[k.id] = "";
  if (!await tpl.neuerEintrag(k, t)) ui.zeigeToast("Eintrag konnte nicht angelegt werden");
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
      <button class="btn btn-primary btn-sm" @click="neueVorlage"><NavIcon name="plus" :size="14" />Neu</button>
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
                  <button v-if="gruppe.eigen" class="btn btn-ghost btn-sm" @click="tpl.oeffne(t)">Bearbeiten</button>
                  <button v-if="gruppe.eigen" class="btn btn-ghost btn-sm" @click="loesche(t)">Löschen</button>
                </div>
              </div>
            </div>
          </template>
        </section>
      </template>
    </template>

    <!-- Bisher liessen sich Vorlagen nur anlegen und löschen. Ohne
         Editor musste man für jede Änderung eine neue Checkliste
         bauen, sie anpassen und erneut als Vorlage speichern. -->
    <section v-if="tpl.offen" class="editor">
      <div class="page-header">
        <div>
          <InlineEdit class="page-title" style="font-size:19px" :model-value="tpl.offen.title"
                      @speichern="t => tpl.benenne(tpl.offen.id, t)" />
          <p class="page-sub">
            {{ tpl.kategorien.length }} Kategorie{{ tpl.kategorien.length === 1 ? '' : 'n' }} ·
            Änderungen wirken sich nicht auf bestehende Checklisten aus
          </p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-ghost btn-sm" @click="neueKategorie">+ Kategorie</button>
          <button class="btn btn-ghost btn-sm" @click="tpl.schliesse()">Schliessen</button>
        </div>
      </div>

      <div v-if="tpl.laedtDetail" style="display:flex;justify-content:center;padding:28px"><div class="spinner"></div></div>

      <p v-else-if="!tpl.kategorien.length" style="font-size:13.5px;color:var(--muted)">
        Noch keine Kategorien. Lege die erste an.
      </p>

      <section v-for="k in tpl.kategorien" :key="k.id" class="ed-kat">
        <div class="ed-kopf">
          <InlineEdit class="ed-titel" :model-value="k.title" @speichern="t => tpl.benenneKategorie(k, t)" />
          <button class="icon-btn" aria-label="Kategorie löschen" @click="loescheKategorie(k)">
            <NavIcon name="trash" :size="13" />
          </button>
        </div>
        <div v-for="e in k.eintraege" :key="e.id" class="ed-zeile">
          <InlineEdit class="ed-text" :model-value="e.title" @speichern="t => tpl.benenneEintrag(k, e, t)" />
          <button class="icon-btn" aria-label="Eintrag löschen" @click="tpl.loescheEintrag(k, e)">
            <NavIcon name="trash" :size="13" />
          </button>
        </div>
        <form class="ed-neu" @submit.prevent="eintragHinzu(k)">
          <input v-model="neuerText[k.id]" placeholder="Eintrag hinzufügen…" maxlength="200">
        </form>
      </section>
    </section>
  </div>
</template>

<style scoped>
.editor{margin-top:26px;padding-top:18px;border-top:1px solid var(--border)}
.ed-kat{margin-bottom:16px}
.ed-kopf{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.ed-titel{font-size:14px;font-weight:700;flex:1}
.ed-zeile{display:flex;align-items:center;gap:6px;padding:4px 0 4px 12px}
.ed-text{flex:1;font-size:14px}
.ed-neu{padding:4px 0 4px 12px}
.ed-neu input{width:100%;max-width:340px;padding:6px 9px;border:1px dashed var(--border);
  border-radius:8px;background:transparent;color:var(--text);font:inherit;font-size:13.5px}
</style>
