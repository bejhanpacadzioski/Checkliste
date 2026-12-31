<script setup>
import {computed} from "vue";
import {useAuth} from "../stores/auth.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {pct} from "../lib/format.js";
import ProgressRing from "../components/ProgressRing.vue";
import NavIcon from "../components/NavIcon.vue";
import Onboarding from "../components/Onboarding.vue";

const auth = useAuth();
const cl = useChecklists();
const ui = useUi();
const emit = defineEmits(["oeffne", "oeffneListe", "neu"]);

/* Beim ersten Start steht statt eines leeren Dashboards eine Auswahl
   fertiger Listen. Gezeigt wird es nur, solange im Profil kein
   Abschluss vermerkt ist — nicht nur in diesem Browser. */
const zeigtOnboarding = computed(() =>
  auth.profile && !auth.profile.onboarded_at && !cl.liste.length && !cl.laedt);

async function ausStarter(s) {
  ui.zeigeLader("Erstelle…");
  const id = await cl.erstelleAusText({titel: s[0], icon: s[1], beschreibung: s[2], text: s[3]});
  await auth.onboardingFertig();
  ui.schliesseLader();
  if (id) emit("oeffneListe", id);
  else ui.zeigeToast("Checkliste konnte nicht erstellt werden");
}

async function leereListe() {
  await auth.onboardingFertig();
  emit("neu");
}

const vorname = computed(() => (auth.anzeigename || "").split(" ")[0] || "");
const gruss = computed(() => {
  const h = new Date().getHours();
  return h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend";
});

const summe = computed(() => {
  let erledigt = 0, gesamt = 0;
  Object.values(cl.fortschritt).forEach(f => { erledigt += f.erledigt; gesamt += f.gesamt; });
  return {erledigt, gesamt, prozent: pct(erledigt, gesamt)};
});

const offene = computed(() => cl.liste
  .map(c => ({...c, f: cl.fortschritt[c.id] || {erledigt: 0, gesamt: 0}}))
  .filter(c => c.f.gesamt > 0 && c.f.erledigt < c.f.gesamt)
  .slice(0, 5));
</script>

<template>
  <Onboarding v-if="zeigtOnboarding"
              @starter="ausStarter"
              @leer="leereListe"
              @ueberspringen="auth.onboardingFertig()" />

  <div v-else style="padding:20px 24px 32px">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ gruss }}{{ vorname ? ', ' + vorname : '' }}</h1>
        <p class="page-sub">
          {{ summe.gesamt ? summe.erledigt + ' von ' + summe.gesamt + ' Einträgen erledigt' : 'Noch keine Einträge' }}
        </p>
      </div>
    </div>

    <div class="dash-cards">
      <div class="dash-card">
        <ProgressRing :pct="summe.prozent" />
        <div><strong>{{ summe.prozent }}%</strong><span>Gesamtfortschritt</span></div>
      </div>
      <div class="dash-card">
        <div class="dash-num">{{ cl.gesamt }}</div>
        <div><strong>Checklisten</strong><span>aktiv</span></div>
      </div>
      <div class="dash-card">
        <div class="dash-num">{{ summe.gesamt - summe.erledigt }}</div>
        <div><strong>Offen</strong><span>noch zu erledigen</span></div>
      </div>
    </div>

    <h2 class="dash-h">Weitermachen</h2>
    <div v-if="!offene.length" class="empty-state" style="padding:28px">
      <div class="empty-icon">✅</div>
      <div class="empty-title">Nichts offen</div>
      <div class="empty-sub">Alle Einträge sind erledigt — oder es gibt noch keine.</div>
      <button class="btn btn-primary" @click="emit('oeffne', 'Check')">Zu den Checklisten</button>
    </div>
    <div v-else class="dash-list">
      <button v-for="c in offene" :key="c.id" class="dash-row" @click="cl.oeffne(c.id)">
        <ProgressRing :pct="pct(c.f.erledigt, c.f.gesamt)" />
        <div>
          <strong>{{ c.title }}</strong>
          <span>{{ c.f.erledigt }}/{{ c.f.gesamt }} erledigt</span>
        </div>
        <NavIcon name="check" :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.dash-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:26px}
.dash-card{display:flex;align-items:center;gap:14px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r);padding:16px;box-shadow:var(--shadow)}
.dash-card strong{display:block;font-size:15px}
.dash-card span{display:block;font-size:12.5px;color:var(--muted)}
.dash-num{font-size:28px;font-weight:700;color:var(--accent);min-width:52px;text-align:center}
.dash-h{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin-bottom:10px}
.dash-list{display:flex;flex-direction:column;gap:8px}
.dash-row{display:flex;align-items:center;gap:14px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r);padding:12px 16px;cursor:pointer;font-family:inherit;text-align:left;color:var(--text)}
.dash-row:hover{border-color:var(--accent)}
.dash-row>div{flex:1}
.dash-row strong{display:block;font-size:14.5px;font-weight:600}
.dash-row span{display:block;font-size:12.5px;color:var(--muted)}
</style>
