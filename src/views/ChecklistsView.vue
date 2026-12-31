<script setup>
import {ref, watch} from "vue";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {fmtD, pct} from "../lib/format.js";
import ProgressRing from "../components/ProgressRing.vue";
import NavIcon from "../components/NavIcon.vue";

const cl = useChecklists();
const ui = useUi();
const sucheRoh = ref(cl.suche);
let timer = null;

/* Erst nach einer kurzen Pause suchen: sonst eine Abfrage je Tastendruck. */
watch(sucheRoh, v => {
  clearTimeout(timer);
  timer = setTimeout(() => cl.setzeSuche(v.trim()), 260);
});

function fortschritt(id) {
  const f = cl.fortschritt[id] || {erledigt: 0, gesamt: 0};
  return {...f, prozent: pct(f.erledigt, f.gesamt)};
}

async function neu() {
  const titel = await ui.frageText({titel: "Neue Checkliste", input: {label: "Titel", placeholder: "z.B. Päckliste Ferien"}});
  if (!titel) return;
  const erstellt = await cl.erstelle(titel);
  if (erstellt) cl.oeffne(erstellt.id);
}

async function loeschen(c) {
  const ok = await ui.frage({
    titel: "Checkliste endgültig löschen?",
    sub: "„" + c.title + "“ wird unwiderruflich gelöscht — samt aller Kategorien und Einträge.",
    confirmLabel: "Löschen", danger: true
  });
  if (!ok) return;
  ui.zeigeLader("Lösche…");
  await cl.loesche(c.id);
  ui.schliesseLader();
  ui.zeigeToast("Gelöscht");
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Checklisten</h1>
        <p class="page-sub">
          <template v-if="cl.tab === 'shared'">{{ cl.gesamt ? cl.gesamt + ' geteilt mit mir' : '' }}</template>
          <template v-else-if="cl.suche">{{ cl.liste.length }} von {{ cl.gesamt }} Treffern</template>
          <template v-else-if="cl.gesamt">{{ cl.gesamt }} Checklist{{ cl.gesamt !== 1 ? 'en' : 'e' }}</template>
        </p>
      </div>
      <button class="btn btn-primary btn-sm" @click="neu"><NavIcon name="plus" :size="14" />Neu</button>
    </div>

    <div class="cl-tabs">
      <button class="cl-tab" :class="{active: cl.tab === 'mine'}" @click="cl.setzeTab('mine')">Meine</button>
      <button class="cl-tab" :class="{active: cl.tab === 'shared'}" @click="cl.setzeTab('shared')">Geteilt mit mir</button>
    </div>

    <div id="clSearchRow" v-if="cl.tab === 'mine'">
      <input v-model="sucheRoh" type="search" placeholder="Checkliste suchen…" aria-label="Checkliste suchen">
    </div>

    <div v-if="cl.laedtListe" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <template v-else>
      <div v-if="!cl.liste.length" class="empty-state">
        <template v-if="cl.tab === 'shared'">
          <div class="empty-icon">🤝</div>
          <div class="empty-title">Keine geteilten Listen</div>
          <div class="empty-sub">Noch hat niemand eine Checkliste mit dir geteilt.</div>
        </template>
        <template v-else-if="cl.suche">
          <div class="empty-icon">🔍</div>
          <div class="empty-title">Keine Treffer</div>
          <div class="empty-sub">Für „{{ cl.suche }}“ wurde nichts gefunden.</div>
          <button class="btn btn-ghost" @click="sucheRoh = ''">Suche zurücksetzen</button>
        </template>
        <template v-else>
          <div class="empty-icon">📋</div>
          <div class="empty-title">Noch keine Checkliste</div>
          <div class="empty-sub">Lege deine erste an — oder starte von einer Vorlage.</div>
          <button class="btn btn-primary" @click="neu">Checkliste anlegen</button>
        </template>
      </div>

      <div v-else class="cl-grid">
        <div v-for="c in cl.liste" :key="c.id" class="cl-card" @click="cl.oeffne(c.id)">
          <div class="cl-ring"><ProgressRing :pct="fortschritt(c.id).prozent" /></div>
          <div class="cl-body">
            <div class="cl-title">{{ c.title }}</div>
            <div class="cl-desc">{{ c.description || 'Keine Beschreibung' }}</div>
            <div class="cl-meta">
              <span>{{ fortschritt(c.id).erledigt }}/{{ fortschritt(c.id).gesamt }} erledigt</span>
              <span v-if="c._recht" class="badge">{{ c._recht === 'edit' ? 'Bearbeiten' : 'Lesen' }}</span>
              <span v-if="c._besitzer" class="badge-owner"><NavIcon name="user" :size="10" />{{ c._besitzer }}</span>
              <span class="cl-date">{{ fmtD(c.created_at) }}</span>
            </div>
            <div class="cl-actions" v-if="cl.tab === 'mine'" @click.stop>
              <button @click="cl.archiviere(c.id, true)">Archivieren</button>
              <button @click="loeschen(c)">Löschen</button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="cl.mehrVorhanden" style="display:flex;justify-content:center;padding:18px">
        <button class="btn btn-ghost btn-sm" @click="cl.mehrLaden()">Mehr laden</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.badge{font-size:11px;font-weight:600;color:var(--accent);background:rgba(99,102,241,.1);padding:2px 7px;border-radius:99px}
.badge-owner{display:inline-flex;align-items:center;gap:3px;font-size:11px;color:var(--muted)}
</style>
