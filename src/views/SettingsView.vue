<script setup>
import {ref, watch} from "vue";
import {useAuth} from "../stores/auth.js";
import {useUi} from "../stores/ui.js";
import {pruefePasswort, PASSWORT_HINWEIS} from "../lib/passwort.js";
import {supabase} from "../lib/supabase.js";
import {APP_VERSION, APP_BUILD} from "../lib/version.js";

const auth = useAuth();
const ui = useUi();
const emit = defineEmits(["admin"]);

const name = ref(auth.profile?.display_name || "");
watch(() => auth.profile?.display_name, v => { name.value = v || ""; });

async function speichereName() {
  const n = name.value.trim();
  if (!n) { ui.zeigeToast("Bitte einen Namen eingeben"); return; }
  await auth.setzeName(n);
  ui.zeigeToast("Gespeichert");
}

async function passwortAendern() {
  const pw = await ui.frageText({
    titel: "Passwort ändern", sub: PASSWORT_HINWEIS,
    input: {label: "Neues Passwort", placeholder: "••••••••"}
  });
  if (!pw) return;
  const schwach = pruefePasswort(pw);
  if (schwach) { ui.zeigeToast(schwach); return; }
  const {error} = await supabase.auth.updateUser({password: pw});
  ui.zeigeToast(error ? "Fehlgeschlagen: " + error.message : "Passwort geändert");
}
</script>

<template>
  <div>
    <div class="page-header">
      <div><h1 class="page-title">Einstellungen</h1><p class="page-sub">Konto und Darstellung</p></div>
    </div>

    <div class="editor-card">
      <h3 class="settings-h">Konto</h3>
      <div class="form-group">
        <label>Anzeigename</label>
        <input v-model="name" type="text" autocomplete="name">
      </div>
      <div class="form-group">
        <label>E-Mail</label>
        <input :value="auth.user?.email" type="email" disabled>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" @click="speichereName">Speichern</button>
        <button class="btn btn-ghost btn-sm" @click="passwortAendern">Passwort ändern</button>
      </div>
    </div>

    <div class="editor-card">
      <h3 class="settings-h">Darstellung &amp; Funktionen</h3>
      <label class="setting-row">
        <span>Dark Mode</span>
        <input type="checkbox" :checked="auth.dark" @change="auth.schalteDark()">
      </label>
      <label class="setting-row">
        <span>Bereich „Reisen“ anzeigen</span>
        <input type="checkbox" :checked="auth.reisenSichtbar" @change="e => auth.setzeReisen(e.target.checked)">
      </label>
    </div>

    <div class="editor-card" v-if="auth.isAdmin">
      <h3 class="settings-h">Administration</h3>
      <p style="font-size:13px;color:var(--muted);margin-bottom:10px">
        Benutzer und Rollen verwalten. Checklisten anderer Personen sind auch für
        Administratoren nicht einsehbar.
      </p>
      <button class="btn btn-ghost btn-sm" @click="emit('admin')">Admin-Bereich öffnen</button>
    </div>

    <div class="editor-card">
      <h3 class="settings-h">Über die App</h3>
      <p style="font-size:13px;color:var(--muted)">Checklists by Bejhan · v{{ APP_VERSION }} · Stand {{ APP_BUILD }}</p>
      <button class="btn btn-ghost btn-sm" style="margin-top:12px" @click="auth.logout()">Abmelden</button>
    </div>
  </div>
</template>

<style scoped>
.setting-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;
  border-bottom:1px solid var(--border);font-size:14px;cursor:pointer}
.setting-row:last-child{border-bottom:none}
</style>
