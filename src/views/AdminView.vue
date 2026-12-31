<script setup>
import {ref, onMounted} from "vue";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "../stores/auth.js";
import {useUi} from "../stores/ui.js";

/* Der Admin-Bereich verwaltet Personen und Rollen — nicht deren Inhalte.

   Die frühere Fassung hatte hier eine Auswahl "Alle Checklisten" und
   "Checklisten von <Person>", und die Datenbank liess das auch zu: die
   Leseregel endete mit "oder is_admin()". Für eine App, die verkauft
   werden soll, ist das die falsche Voreinstellung — wer eine Checkliste
   anlegt, erwartet nicht, dass der Betreiber mitliest. Die Ansicht ist
   deshalb entfernt und die Datenbank erlaubt es nicht mehr. */
const auth = useAuth();
const ui = useUi();
defineEmits(["zurueck"]);

const nutzer = ref([]);
const laedt = ref(true);

const ROLLEN = [
  {wert: "user", text: "User"},
  {wert: "admin", text: "Admin"},
  {wert: "super_admin", text: "Super Admin"}
];

async function lade() {
  laedt.value = true;
  try {
    const [{data: profile}, {data: rollen}] = await Promise.all([
      supabase.from("profiles").select("id,display_name,email,created_at"),
      supabase.from("organization_members").select("user_id,role,organization_id")
    ]);
    const rolleVon = Object.fromEntries((rollen || []).map(r => [r.user_id, r]));
    nutzer.value = (profile || []).map(p => ({
      ...p,
      rolle: rolleVon[p.id]?.role || "user",
      orgId: rolleVon[p.id]?.organization_id || null
    }));
  } finally { laedt.value = false; }
}
onMounted(lade);

async function setzeRolle(u, rolle) {
  if (u.id === auth.user?.id) {
    ui.zeigeToast("Die eigene Rolle lässt sich hier nicht ändern");
    await lade();
    return;
  }
  const {error} = await supabase.from("organization_members")
    .update({role: rolle}).eq("user_id", u.id);
  if (error) { ui.zeigeToast("Konnte nicht geändert werden"); await lade(); return; }
  u.rolle = rolle;
  ui.zeigeToast("Rolle geändert");
}
</script>

<template>
  <div>
    <div class="page-header">
      <div><h1 class="page-title">Admin</h1><p class="page-sub">Benutzer &amp; Rollen</p></div>
      <button class="btn btn-ghost btn-sm" @click="$emit('zurueck')">Einstellungen</button>
    </div>

    <div class="editor-card hinweis">
      <strong>Checklisten sind privat.</strong>
      Auch Administratoren können die Checklisten anderer Personen weder sehen noch
      öffnen — das stellt die Datenbank sicher, nicht nur diese Ansicht. Geteilt wird
      ausschliesslich von der Person, der die Checkliste gehört.
    </div>

    <div v-if="laedt" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <div v-else class="editor-card">
      <h3 class="settings-h">Benutzer ({{ nutzer.length }})</h3>
      <div v-for="u in nutzer" :key="u.id" class="user-row">
        <div style="flex:1;min-width:0">
          <strong>{{ u.display_name || '—' }}</strong>
          <span>{{ u.email }}</span>
        </div>
        <select :value="u.rolle" :disabled="u.id === auth.user?.id"
                @change="e => setzeRolle(u, e.target.value)">
          <option v-for="r in ROLLEN" :key="r.wert" :value="r.wert">{{ r.text }}</option>
        </select>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hinweis{font-size:13px;line-height:1.5;color:var(--muted);border-left:3px solid var(--accent)}
.hinweis strong{color:var(--text);display:block;margin-bottom:3px}
.user-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}
.user-row:last-child{border-bottom:none}
.user-row strong{display:block;font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-row span{display:block;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
