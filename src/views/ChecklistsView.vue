<script setup>
import {ref, watch} from "vue";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {fmtD, pct} from "../lib/format.js";
import ProgressRing from "../components/ProgressRing.vue";
import NavIcon from "../components/NavIcon.vue";
import ImportPanel from "../components/ImportPanel.vue";

const cl = useChecklists();
const ui = useUi();
const sucheRoh = ref(cl.suche);
const archivOffen = ref(false);
const importOffen = ref(false);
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

/* App.vue ruft das auf, wenn aus dem Onboarding heraus "Leere
   Checkliste" gewählt wurde. */
defineExpose({neu});

async function duplizieren(c) {
  const titel = await ui.frageText({
    titel: "Checkliste duplizieren",
    sub: "Kategorien und Einträge werden kopiert, die Haken zurückgesetzt.",
    input: {label: "Name", value: c.title + " Kopie"}
  });
  if (!titel) return;
  ui.zeigeLader("Dupliziere…");
  const neu = await cl.dupliziere(c.id, titel);
  ui.schliesseLader();
  ui.zeigeToast(neu ? "Dupliziert" : "Duplizieren fehlgeschlagen");
}

async function alsVorlage(c) {
  const titel = await ui.frageText({
    titel: "Als Vorlage speichern",
    sub: "Die Checkliste wird als wiederverwendbare Vorlage kopiert.",
    input: {label: "Name der Vorlage", value: c.title}
  });
  if (!titel) return;
  ui.zeigeLader("Erstelle Vorlage…");
  const ok = await cl.alsVorlageSpeichern(c.id, titel);
  ui.schliesseLader();
  ui.zeigeToast(ok ? "Vorlage erstellt" : "Vorlage konnte nicht erstellt werden");
}

async function archivieren(c) {
  const ok = await ui.frage({
    titel: "Archivieren?",
    sub: "„" + c.title + "“ wird ausgeblendet. Im Archiv lässt sie sich jederzeit zurückholen.",
    confirmLabel: "Archivieren"
  });
  if (!ok) return;
  ui.zeigeLader("Archiviere…");
  await cl.archiviere(c.id);
  ui.schliesseLader();
  ui.zeigeToast("Archiviert");
}

async function archivOeffnen() {
  archivOffen.value = true;
  await cl.ladeArchiv();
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
      <button class="btn btn-ghost btn-sm" @click="importOffen = true">
        <NavIcon name="download" :size="14" />Importieren
      </button>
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
            <div class="cl-title"><span v-if="c.icon" class="cl-sym">{{ c.icon }}</span>{{ c.title }}</div>
            <div class="cl-desc">{{ c.description || 'Keine Beschreibung' }}</div>
            <div class="cl-meta">
              <span>{{ fortschritt(c.id).erledigt }}/{{ fortschritt(c.id).gesamt }} erledigt</span>
              <span v-if="c._recht" class="badge">{{ c._recht === 'edit' ? 'Bearbeiten' : 'Lesen' }}</span>
              <span v-if="c._besitzer" class="badge-owner"><NavIcon name="user" :size="10" />{{ c._besitzer }}</span>
              <span class="cl-date">{{ fmtD(c.created_at) }}</span>
            </div>
            <div class="cl-actions" v-if="cl.tab === 'mine'" @click.stop>
              <button @click="duplizieren(c)">Duplizieren</button>
              <button @click="alsVorlage(c)">Als Vorlage</button>
              <button @click="archivieren(c)">Archivieren</button>
              <button @click="loeschen(c)">Löschen</button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="cl.mehrVorhanden" style="display:flex;justify-content:center;padding:18px">
        <button class="btn btn-ghost btn-sm" @click="cl.mehrLaden()">Mehr laden</button>
      </div>
    </template>

    <!-- Ohne diesen Bereich wäre "Archivieren" ein Einwegknopf: die Liste
         verschwände aus der Übersicht und wäre nirgends mehr zu finden. -->
    <section v-if="cl.tab === 'mine'" class="archiv">
      <button v-if="!archivOffen" class="btn btn-ghost btn-sm" @click="archivOeffnen">
        <NavIcon name="archive" :size="14" />Archiv anzeigen
      </button>

      <template v-else>
        <div class="page-header" style="margin-top:8px">
          <div><h2 class="page-title" style="font-size:18px">Archiv</h2>
            <p class="page-sub">{{ cl.archiv.length }} archiviert</p></div>
          <button class="btn btn-ghost btn-sm" @click="archivOffen = false">Schliessen</button>
        </div>

        <div v-if="cl.laedtArchiv" style="display:flex;justify-content:center;padding:24px"><div class="spinner"></div></div>
        <div v-else-if="!cl.archiv.length" class="empty-state" style="padding:28px 0">
          <div class="empty-icon">🗂️</div>
          <div class="empty-title">Keine archivierten Checklisten</div>
        </div>
        <div v-else class="cl-grid">
          <div v-for="a in cl.archiv" :key="a.id" class="cl-card">
            <div class="cl-body">
              <div class="cl-title"><span v-if="a.icon" class="cl-sym">{{ a.icon }}</span>{{ a.title }}</div>
              <div class="cl-desc">{{ a.description || 'Keine Beschreibung' }}</div>
              <div class="cl-meta">
                <span class="cl-date">archiviert am {{ fmtD(a.deleted_at) }}</span>
              </div>
              <div class="cl-actions">
                <button @click="cl.stelleWiederHer(a.id)">Wiederherstellen</button>
                <button @click="loeschen(a)">Endgültig löschen</button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </section>

    <div v-if="importOffen" class="imp-overlay" @click.self="importOffen = false">
      <div class="imp-fenster">
        <ImportPanel @schliessen="importOffen = false"
                     @fertig="id => { importOffen = false; cl.oeffne(id); }" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.badge{font-size:11px;font-weight:600;color:var(--accent);background:rgba(99,102,241,.1);padding:2px 7px;border-radius:99px}
.badge-owner{display:inline-flex;align-items:center;gap:3px;font-size:11px;color:var(--muted)}
.imp-overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:60;
  display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto}
.imp-fenster{background:var(--surface);border-radius:var(--r);width:100%;max-width:560px;
  box-shadow:0 20px 60px rgba(0,0,0,.25)}
@media(max-width:640px){.imp-overlay{padding:0}.imp-fenster{max-width:none;min-height:100%;border-radius:0}}
.cl-sym{margin-right:7px}
.archiv{margin-top:28px;padding-top:18px;border-top:1px solid var(--border)}
</style>
