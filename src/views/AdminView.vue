<script setup>
import {ref, onMounted} from "vue";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "../stores/auth.js";
import {useUi} from "../stores/ui.js";
import {legeKontoAn, loescheKonto, setzeSperre, setzePasswort} from "../lib/adminApi.js";
import {istEmail, normEmail} from "../lib/format.js";
import {pruefePasswort, PASSWORT_HINWEIS} from "../lib/passwort.js";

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
      supabase.from("profiles").select("id,display_name,email,created_at,is_disabled"),
      supabase.from("organization_members").select("user_id,role,organization_id")
    ]);
    const rolleVon = Object.fromEntries((rollen || []).map(r => [r.user_id, r]));
    nutzer.value = (profile || []).map(p => ({
      ...p,
      rolle: rolleVon[p.id]?.role || "user",
      gesperrt: !!p.is_disabled,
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

/* Neues Konto anlegen. Das Passwort wird direkt gesetzt, damit die
   Person sich sofort anmelden kann — gedacht für Konten, die nicht aus
   der Selbstregistrierung kommen. */
const neuesKonto = ref({name: "", email: "", passwort: "", rolle: "user"});
const formularOffen = ref(false);
const meldung = ref("");
const meldungGut = ref(false);

async function anlegen() {
  meldung.value = ""; meldungGut.value = false;
  const name = neuesKonto.value.name.trim();
  const email = normEmail(neuesKonto.value.email);
  const pw = neuesKonto.value.passwort;

  if (!name || !email || !pw) { meldung.value = "Name, E-Mail und Passwort sind erforderlich."; return; }
  if (!istEmail(email)) { meldung.value = "Diese E-Mail-Adresse ist nicht gültig."; return; }
  const schwach = pruefePasswort(pw);
  if (schwach) { meldung.value = schwach; return; }

  ui.zeigeLader("Lege Konto an…");
  const r = await legeKontoAn({email, passwort: pw, name, orgId: auth.orgId, rolle: neuesKonto.value.rolle});
  ui.schliesseLader();
  if (r.fehler) { meldung.value = r.fehler; return; }

  neuesKonto.value = {name: "", email: "", passwort: "", rolle: "user"};
  meldungGut.value = true; meldung.value = "Konto angelegt.";
  ui.zeigeToast("Konto angelegt");
  await lade();
}

/* Sperren statt löschen ist der Normalfall: die Daten bleiben, die
   Anmeldung ist blockiert und lässt sich zurücknehmen. */
async function schalteSperre(u) {
  const sperren = !u.gesperrt;
  const ok = await ui.frage({
    titel: (u.display_name || u.email) + (sperren ? " sperren?" : " entsperren?"),
    sub: sperren
      ? "Die Anmeldung wird blockiert. Die Daten bleiben erhalten und die Sperre lässt sich wieder aufheben."
      : "Die Person kann sich wieder anmelden.",
    confirmLabel: sperren ? "Sperren" : "Entsperren", danger: sperren
  });
  if (!ok) return;

  ui.zeigeLader(sperren ? "Sperre…" : "Entsperre…");
  const r = await setzeSperre(u.id, sperren);
  if (!r.fehler) await supabase.from("profiles").update({is_disabled: sperren}).eq("id", u.id);
  ui.schliesseLader();
  if (r.fehler) { ui.zeigeToast(r.fehler); return; }
  u.gesperrt = sperren;
  ui.zeigeToast(sperren ? "Konto gesperrt" : "Konto entsperrt");
}

async function neuesPasswort(u) {
  const pw = await ui.frageText({
    titel: "Passwort setzen",
    sub: "Für " + (u.display_name || u.email) + ". " + PASSWORT_HINWEIS,
    input: {label: "Neues Passwort", typ: "password", placeholder: "••••••••"}
  });
  if (!pw) return;
  const schwach2 = pruefePasswort(pw);
  if (schwach2) { ui.zeigeToast(schwach2); return; }
  ui.zeigeLader("Speichere…");
  const r = await setzePasswort(u.id, pw);
  ui.schliesseLader();
  ui.zeigeToast(r.fehler || "Passwort gesetzt");
}

/* Löschen ist endgültig und trifft auch die Inhalte der Person. Darum
   wird der Name abgetippt, nicht nur bestätigt. */
async function kontoLoeschen(u) {
  const bezeichnung = u.display_name || u.email;
  const eingabe = await ui.frageText({
    titel: "Konto endgültig löschen?",
    sub: "Alle Daten von " + bezeichnung + " werden gelöscht — das lässt sich nicht rückgängig machen. " +
         "Tippe zur Bestätigung die E-Mail-Adresse ab: " + u.email,
    input: {label: "E-Mail-Adresse", placeholder: u.email}
  });
  if (!eingabe) return;
  if (normEmail(eingabe) !== normEmail(u.email)) { ui.zeigeToast("Die Adresse stimmt nicht — nichts gelöscht"); return; }

  ui.zeigeLader("Lösche…");
  const r = await loescheKonto(u.id, u.orgId || auth.orgId);
  ui.schliesseLader();
  if (r.fehler) { ui.zeigeToast(r.fehler); return; }
  ui.zeigeToast("Konto gelöscht");
  await lade();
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

    <template v-else>
      <div class="editor-card">
        <div class="kopf">
          <h3 class="settings-h" style="margin:0">Benutzer ({{ nutzer.length }})</h3>
          <button class="btn btn-sm" :class="formularOffen ? 'btn-ghost' : 'btn-primary'"
                  @click="formularOffen = !formularOffen">
            {{ formularOffen ? 'Abbrechen' : 'Konto anlegen' }}
          </button>
        </div>

        <form v-if="formularOffen" class="neu" @submit.prevent="anlegen">
          <div class="zwei">
            <label>Name<input v-model="neuesKonto.name" autocomplete="off" maxlength="120"></label>
            <label>E-Mail<input v-model="neuesKonto.email" type="email" autocomplete="off" inputmode="email"></label>
          </div>
          <div class="zwei">
            <label>Passwort<input v-model="neuesKonto.passwort" type="password" autocomplete="new-password"></label>
            <label>Rolle
              <select v-model="neuesKonto.rolle">
                <option v-for="r in ROLLEN" :key="r.wert" :value="r.wert">{{ r.text }}</option>
              </select>
            </label>
          </div>
          <div class="neu-fuss">
            <p v-if="meldung" :class="meldungGut ? 'gut' : 'schlecht'">{{ meldung }}</p>
            <button class="btn btn-primary btn-sm" type="submit">Anlegen</button>
          </div>
        </form>

        <div v-for="u in nutzer" :key="u.id" class="user-row" :class="{gesperrt: u.gesperrt}">
          <div style="flex:1;min-width:0">
            <strong>
              {{ u.display_name || '—' }}
              <em v-if="u.gesperrt">gesperrt</em>
              <em v-else-if="u.id === auth.user?.id" class="ich">du</em>
            </strong>
            <span>{{ u.email }}</span>
          </div>
          <select :value="u.rolle" :disabled="u.id === auth.user?.id" aria-label="Rolle"
                  @change="e => setzeRolle(u, e.target.value)">
            <option v-for="r in ROLLEN" :key="r.wert" :value="r.wert">{{ r.text }}</option>
          </select>
          <div v-if="u.id !== auth.user?.id" class="u-aktionen">
            <button class="btn-plain" @click="neuesPasswort(u)">Passwort</button>
            <button class="btn-plain" @click="schalteSperre(u)">{{ u.gesperrt ? 'Entsperren' : 'Sperren' }}</button>
            <button class="btn-plain gefahr" @click="kontoLoeschen(u)">Löschen</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hinweis{font-size:13px;line-height:1.5;color:var(--muted);border-left:3px solid var(--accent)}
.hinweis strong{color:var(--text);display:block;margin-bottom:3px}
.kopf{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.neu{padding:14px;margin-bottom:14px;border:1px solid var(--border);border-radius:var(--r);background:var(--bg)}
.neu .zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}
.neu label{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.neu input,.neu select{display:block;width:100%;margin-top:5px;padding:8px 10px;border:1px solid var(--border);
  border-radius:9px;background:var(--surface);color:var(--text);font:inherit;font-size:14px;
  text-transform:none;letter-spacing:normal;font-weight:400}
.neu-fuss{display:flex;align-items:center;justify-content:space-between;gap:10px}
.neu-fuss p{margin:0;font-size:13px}
.neu-fuss .gut{color:var(--success)}
.neu-fuss .schlecht{color:var(--danger)}
.user-row.gesperrt{opacity:.6}
.user-row em{font-style:normal;font-size:10.5px;font-weight:700;text-transform:uppercase;
  letter-spacing:.05em;color:var(--danger);margin-left:6px}
.user-row em.ich{color:var(--muted)}
.user-row select{padding:5px 8px;border:1px solid var(--border);border-radius:8px;
  background:var(--bg);color:var(--text);font:inherit;font-size:13px}
.user-row select:disabled{opacity:.5}
.u-aktionen{display:flex;gap:10px;flex-shrink:0}
.u-aktionen .btn-plain{font-size:12.5px;color:var(--muted)}
.u-aktionen .btn-plain:hover{color:var(--text)}
.u-aktionen .gefahr:hover{color:var(--danger)}
@media(max-width:640px){
  .neu .zwei{grid-template-columns:1fr}
  .user-row{flex-wrap:wrap}
  .u-aktionen{width:100%;justify-content:flex-end}
}
.user-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}
.user-row:last-child{border-bottom:none}
.user-row strong{display:block;font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-row span{display:block;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
