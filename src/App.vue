<script setup>
import {ref, computed, onMounted, onUnmounted, watch, nextTick} from "vue";
import {useAuth} from "./stores/auth.js";
import {useUi} from "./stores/ui.js";
import {useChecklists} from "./stores/checklists.js";
import {APP_VERSION, APP_BUILD} from "./lib/version.js";

import AuthView from "./views/AuthView.vue";
import HomeView from "./views/HomeView.vue";
import ChecklistsView from "./views/ChecklistsView.vue";
import TemplatesView from "./views/TemplatesView.vue";
import TripsView from "./views/TripsView.vue";
import SettingsView from "./views/SettingsView.vue";
import AdminView from "./views/AdminView.vue";
import ChecklistDetail from "./views/ChecklistDetail.vue";

import NavIcon from "./components/NavIcon.vue";
import ToastBar from "./components/ToastBar.vue";
import SaveAlert from "./components/SaveAlert.vue";
import AppLoader from "./components/AppLoader.vue";
import ModalHost from "./components/ModalHost.vue";
import SharePanel from "./components/SharePanel.vue";

const auth = useAuth();
const ui = useUi();
const cl = useChecklists();
const checklistenAnsicht = ref(null);

const ansicht = ref("Check");
const sidebarOffen = ref(false);

/* Welche Ansicht in welche Gruppe der unteren Leiste gehört. Auf dem
   Handy gibt es vier Gruppen; Untereinträge erscheinen als Pillen. */
const GRUPPE = {Home: "Home", Check: "Checklisten", Tpl: "Checklisten", Trips: "Reisen", Settings: "Mehr", Admin: "Mehr"};
const gruppe = computed(() => GRUPPE[ansicht.value] || "Home");

const erlaubteAnsichten = computed(() => [
  "Home", "Check", "Tpl", "Settings",
  ...(auth.reisenSichtbar ? ["Trips"] : []),
  ...(auth.isAdmin ? ["Admin"] : [])
]);

const unterPillen = computed(() => {
  if (gruppe.value === "Checklisten") return [{v: "Check", t: "Checklisten"}, {v: "Tpl", t: "Vorlagen"}];
  if (gruppe.value === "Mehr" && auth.isAdmin) return [{v: "Settings", t: "Einstellungen"}, {v: "Admin", t: "Admin"}];
  return [];
});

/* Escape schliesst das oberste offene Fenster. Die Reihenfolge ist
   wichtig: ein Dialog liegt über dem Detailfenster, also muss er
   zuerst weichen. Ein offener Dialog wartet auf eine Antwort — Escape
   gilt dort als Abbruch. */
function aufEscape(e) {
  if (e.key !== "Escape") return;
  if (ui.modal) { ui._antwort(null); return; }
  if (cl.offen) { cl.schliesse(); return; }
  if (sidebarOffen.value) sidebarOffen.value = false;
}
onMounted(() => {
  document.addEventListener("keydown", aufEscape);
  addEventListener("popstate", aufVerlauf);
});
onUnmounted(() => {
  document.removeEventListener("keydown", aufEscape);
  removeEventListener("popstate", aufVerlauf);
});

/* Aus dem Onboarding heraus: zur Checklistenansicht wechseln und die
   neue Liste gleich aufschlagen. */
async function oeffneListe(id) {
  zeige("Check");
  await cl.oeffne(id);
}
async function neueListe() {
  zeige("Check");
  await nextTick();
  checklistenAnsicht.value?.neu();
}

function zeige(v) {
  if (!erlaubteAnsichten.value.includes(v)) v = "Home";
  ansicht.value = v;
  sidebarOffen.value = false;
  try { localStorage.setItem("lastView", v); } catch { /* privater Modus */ }
}

/* ── Der Zurück-Knopf ──────────────────────────────────────────────────

   Vorher benutzte zeige() history.replaceState: das ERSETZT den
   Eintrag, statt einen neuen anzulegen. Es entstand also nie ein
   Schritt, zu dem man hätte zurückgehen können, und auf popstate hörte
   niemand. Wer eine Checkliste öffnete und dann zurück drückte, verliess
   die App.

   Die Staffelung ist dieselbe wie bei Escape: ein Dialog liegt über dem
   Detailfenster, dieses über der Seitenleiste, und darunter liegt die
   Ansicht. „Tiefe“ zählt, wie viel gerade übereinanderliegt.

   Drei Fälle, und jeder braucht einen anderen Umgang mit dem Verlauf:

     Ansicht gewechselt  → ein neuer Eintrag (pushState)
     etwas geöffnet      → ein neuer Eintrag
     etwas geschlossen   → KEIN neuer Eintrag, sondern zurückgehen

   Der dritte Fall ist der, den man leicht übersieht. Wer einen Dialog
   mit einem Knopf schliesst, darf keinen Eintrag erzeugen — sonst
   stünde im Verlauf „Dialog offen, Dialog zu“, und der Zurück-Knopf
   machte den eben geschlossenen Dialog wieder auf. */
let ausDemVerlauf = false;       // gerade wird ein Eintrag angewandt

function schnappschuss() {
  return {
    v: ansicht.value,
    d: cl.offen?.id || null,
    m: !!ui.modal,
    s: sidebarOffen.value
  };
}
const tiefe = z => (z.s ? 1 : 0) + (z.d ? 1 : 0) + (z.m ? 1 : 0);
const gleich = (a, b) => !!a && !!b && a.v === b.v && a.d === b.d && a.m === b.m && a.s === b.s;

watch(schnappschuss, neu => {
  if (ausDemVerlauf) return;
  const alt = history.state;
  if (gleich(alt, neu)) return;

  neu.t = tiefe(neu);
  const ziel = "#" + String(neu.v).toLowerCase();

  if (alt && alt.v === neu.v && neu.t < alt.t) {
    /* Etwas wurde geschlossen. So viele Schritte zurück, wie Ebenen
       weggefallen sind — aber nie weiter, als wir selbst gelegt haben,
       sonst verliesse man die App. */
    const schritte = Math.min(alt.t - neu.t, alt.t || 0);
    if (schritte > 0) { history.go(-schritte); return; }
  }
  if (alt && alt.v === neu.v && neu.t === alt.t) history.replaceState(neu, "", ziel);
  else history.pushState(neu, "", ziel);
});

async function aufVerlauf(e) {
  const z = e.state;
  if (!z || !z.v) return;        // ein fremder Eintrag, etwa von der Anmeldung
  ausDemVerlauf = true;
  try {
    // Von oben nach unten abbauen, in derselben Reihenfolge wie Escape
    if (!z.m && ui.modal) ui._antwort(null);
    if (z.v !== ansicht.value && erlaubteAnsichten.value.includes(z.v)) {
      ansicht.value = z.v;
      try { localStorage.setItem("lastView", z.v); } catch { /* privater Modus */ }
    }
    sidebarOffen.value = !!z.s;
    const offenJetzt = cl.offen?.id || null;
    if (z.d !== offenJetzt) {
      if (z.d) await cl.oeffne(z.d); else cl.schliesse();
    }
  } finally {
    await nextTick();
    ausDemVerlauf = false;
  }
}

onMounted(async () => {
  ui.zeigeLader("Lade App\u2026");
  try {
    await auth.pruefeSitzung();
    if (auth.angemeldet) {
      await cl.ladeListe();
      let letzte = "Home";
      try { letzte = localStorage.getItem("lastView") || "Home"; } catch { /* privater Modus */ }
      zeige(letzte);
      /* Der erste Eintrag bekommt seinen Zustand, sonst wüsste der
         Zurück-Knopf beim ersten Mal nicht, wohin. */
      history.replaceState({...schnappschuss(), t: 0}, "", "#" + letzte.toLowerCase());
    }
  } finally { ui.schliesseLader(); }
});

/* Nach Anmeldung oder Abmeldung den Anfangszustand herstellen. */
watch(() => auth.angemeldet, async an => {
  // Beim Start setzt pruefeSitzung() erst angemeldet und danach bereit.
  // Ohne diese Zeile liefe hier ein zweiter Ladevorgang parallel zu dem
  // aus onMounted. Nach einer späteren Anmeldung ist bereit schon true.
  if (!an || !auth.bereit) return;
  ui.zeigeLader("Lade App\u2026");
  try { await cl.ladeListe(); zeige("Home"); } finally { ui.schliesseLader(); }
});
</script>

<template>
  <SaveAlert @reload="() => location.reload()" />
  <AppLoader />
  <ToastBar />
  <ModalHost />

  <AuthView v-if="auth.bereit && !auth.angemeldet" />

  <div id="shell" v-else-if="auth.angemeldet" style="display:flex">
    <div id="sidebarBackdrop" :class="{show: sidebarOffen}" @click="sidebarOffen = false"></div>

    <aside id="sidebar" :class="{open: sidebarOffen}">
      <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:10px">
        <button class="icon-btn" title="Dark Mode" @click="auth.schalteDark()">
          <NavIcon :name="auth.dark ? 'sun' : 'moon'" :size="15" />
        </button>
        <button class="btn-plain" @click="auth.logout()">Abmelden</button>
      </div>

      <div class="sidebar-logo">
        <svg viewBox="0 0 28 28" fill="none"><rect width="28" height="28" rx="8" fill="url(#slg)"/>
          <path d="M9 14h4m0 0 3-4 3 4M13 14v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <defs><linearGradient id="slg" x1="0" y1="0" x2="28" y2="28"><stop stop-color="#334155"/><stop offset="1" stop-color="#475569"/></linearGradient></defs>
        </svg>
        <div><span class="lname">Checklists</span><span class="lsub">by Bejhan</span></div>
      </div>

      <nav class="snav">
        <button class="nav-item" :class="{active: ansicht === 'Home'}" style="margin-bottom:6px" @click="zeige('Home')">
          <NavIcon name="home" />Dashboard
        </button>
        <div class="nav-group-label">Checklisten</div>
        <button class="nav-item" :class="{active: ansicht === 'Check'}" @click="zeige('Check')">
          <NavIcon name="check" />Checklisten
        </button>
        <button class="nav-item" :class="{active: ansicht === 'Tpl'}" @click="zeige('Tpl')">
          <NavIcon name="template" />Vorlagen
        </button>
        <template v-if="auth.reisenSichtbar">
          <div class="nav-group-label" style="margin-top:10px">Reisen</div>
          <button class="nav-item" :class="{active: ansicht === 'Trips'}" @click="zeige('Trips')">
            <NavIcon name="trip" />Reisen
          </button>
        </template>
        <button class="nav-item" :class="{active: ansicht === 'Settings' || ansicht === 'Admin'}"
                style="margin-top:10px" @click="zeige('Settings')">
          <NavIcon name="settings" />Einstellungen
        </button>
      </nav>

      <div class="suser">
        <span class="uname">{{ auth.anzeigename }}</span>
        <span class="uemail">{{ auth.user?.email }}</span>
        <div style="text-align:center;margin-top:12px;font-size:11px;color:var(--muted);opacity:.6">
          v{{ APP_VERSION }} · Stand {{ APP_BUILD }}
        </div>
      </div>
    </aside>

    <div id="main">
      <header id="topbar">
        <button class="icon-btn burger" aria-label="Menü öffnen" @click="sidebarOffen = true">
          <NavIcon name="menu" :size="20" />
        </button>
        <span class="logo-text">Checklists</span>
        <div class="topbar-actions">
          <button class="icon-btn" title="Dark Mode" @click="auth.schalteDark()">
            <NavIcon :name="auth.dark ? 'sun' : 'moon'" :size="16" />
          </button>
          <button class="btn-plain" @click="auth.logout()">Abmelden</button>
        </div>
      </header>

      <div id="content">
        <HomeView v-if="ansicht === 'Home'" @oeffne="zeige"
                  @oeffne-liste="oeffneListe" @neu="neueListe" />
        <ChecklistsView v-else-if="ansicht === 'Check'" ref="checklistenAnsicht" />
        <TemplatesView v-else-if="ansicht === 'Tpl'" />
        <TripsView v-else-if="ansicht === 'Trips'" />
        <SettingsView v-else-if="ansicht === 'Settings'" @admin="zeige('Admin')" />
        <AdminView v-else-if="ansicht === 'Admin'" @zurueck="zeige('Settings')" />
      </div>

      <nav id="bottomNav">
        <div id="bnavSub" v-if="unterPillen.length"
             style="padding:6px 8px 8px;border-bottom:1px solid var(--border);margin-bottom:6px">
          <div style="display:flex;gap:6px;justify-content:center">
            <button v-for="p in unterPillen" :key="p.v" class="bnav-sub-pill"
                    :class="{active: ansicht === p.v}" @click="zeige(p.v)">{{ p.t }}</button>
          </div>
        </div>
        <div id="bnavMain">
          <button class="bnav-item" :class="{active: gruppe === 'Home'}" @click="zeige('Home')">
            <NavIcon name="home" />Home
          </button>
          <button class="bnav-item" :class="{active: gruppe === 'Checklisten'}" @click="zeige('Check')">
            <NavIcon name="check" />Checklisten
          </button>
          <button v-if="auth.reisenSichtbar" class="bnav-item" :class="{active: gruppe === 'Reisen'}" @click="zeige('Trips')">
            <NavIcon name="trip" />Reisen
          </button>
          <button class="bnav-item" :class="{active: gruppe === 'Mehr'}" @click="zeige('Settings')">
            <NavIcon name="settings" />Mehr
          </button>
        </div>
      </nav>
    </div>
  </div>

  <ChecklistDetail />
  <SharePanel />
</template>

<style>
/* Zwei Knöpfe, die vorher als langer style-Text im HTML standen. */
.btn-plain{background:none;border:1px solid var(--border);border-radius:8px;padding:6px 10px;
  font-size:12px;font-weight:500;color:var(--muted);cursor:pointer;font-family:inherit;white-space:nowrap}
.btn-plain:hover{color:var(--text);border-color:var(--muted)}
</style>
