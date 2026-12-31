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
onMounted(() => document.addEventListener("keydown", aufEscape));
onUnmounted(() => document.removeEventListener("keydown", aufEscape));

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
  history.replaceState({view: v}, "", "#" + v.toLowerCase());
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
