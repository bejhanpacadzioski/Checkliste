<script setup>
import {ref, computed} from "vue";
import {useAuth} from "../stores/auth.js";
import {APP_VERSION, APP_BUILD} from "../lib/version.js";
import {PASSWORT_HINWEIS} from "../lib/passwort.js";

const auth = useAuth();
const name = ref(""), email = ref(""), pw = ref(""), pw2 = ref("");
const meldung = ref(null);          // {text, gut:boolean}
const laeuft = ref(false);

const titel = computed(() => ({
  login: "Anmelden", signup: "Registrieren",
  forgot: "Link anfordern", recovery: "Neues Passwort speichern"
}[auth.modus]));

function setzeModus(m) { auth.modus = m; meldung.value = null; }

/* Die Store-Methoden geben entweder null (alles gut), einen Fehlertext
   oder {hinweis} für eine freundliche Rückmeldung zurück. */
function zeige(r) {
  if (r == null) { meldung.value = null; return; }
  if (typeof r === "string") { meldung.value = {text: r, gut: false}; return; }
  meldung.value = {text: r.hinweis, gut: true};
}

async function absenden() {
  if (laeuft.value) return;
  laeuft.value = true;
  try {
    if (auth.modus === "login") zeige(await auth.login(email.value.trim(), pw.value));
    else if (auth.modus === "signup") zeige(await auth.signup(name.value.trim(), email.value.trim(), pw.value, pw2.value));
    else if (auth.modus === "forgot") zeige(await auth.forgot(email.value.trim()));
    else if (auth.modus === "recovery") zeige(await auth.recovery(pw.value, pw2.value));
  } finally { laeuft.value = false; }
}

/* laeuft bleibt hier absichtlich gesetzt: gelingt die Weiterleitung,
   verlaesst der Browser die Seite ohnehin. Nur im Fehlerfall wird der
   Knopf wieder frei. */
async function mitGoogle() {
  if (laeuft.value) return;
  laeuft.value = true;
  const fehler = await auth.mitGoogle();
  if (fehler) { zeige(fehler); laeuft.value = false; }
}
</script>

<template>
  <div id="loginScreen" class="show">
    <div class="login-box">
      <div class="login-logo">
        <svg viewBox="0 0 44 44" fill="none" style="width:44px;height:44px">
          <rect width="44" height="44" rx="12" fill="url(#llg)"/>
          <path d="M14 22h6m0 0 4-6 4 6M20 22v6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <defs><linearGradient id="llg" x1="0" y1="0" x2="44" y2="44"><stop stop-color="#334155"/><stop offset="1" stop-color="#475569"/></linearGradient></defs>
        </svg>
        <h1>Checklists</h1>
        <p>by Bejhan</p>
      </div>

      <div class="auth-tabs" v-if="auth.modus === 'login' || auth.modus === 'signup'">
        <button class="auth-tab" :class="{active: auth.modus === 'login'}" @click="setzeModus('login')">Anmelden</button>
        <button class="auth-tab" :class="{active: auth.modus === 'signup'}" @click="setzeModus('signup')">Registrieren</button>
      </div>

      <form @submit.prevent="absenden">
        <div class="form-group" v-if="auth.modus === 'signup'">
          <label>Name</label>
          <input v-model="name" type="text" autocomplete="name" placeholder="Vor- und Nachname">
        </div>

        <div class="form-group" v-if="auth.modus !== 'recovery'">
          <label>E-Mail</label>
          <input v-model="email" type="email" autocomplete="email" placeholder="name@domain.ch">
        </div>

        <div class="form-group" v-if="auth.modus !== 'forgot'">
          <label>{{ auth.modus === 'recovery' ? 'Neues Passwort' : 'Passwort' }}</label>
          <input v-model="pw" type="password"
                 :autocomplete="auth.modus === 'login' ? 'current-password' : 'new-password'"
                 placeholder="••••••••">
          <p v-if="auth.modus === 'signup' || auth.modus === 'recovery'" class="pw-hinweis">
            {{ PASSWORT_HINWEIS }}
          </p>
        </div>

        <div class="form-group" v-if="auth.modus === 'signup' || auth.modus === 'recovery'">
          <label>Passwort bestätigen</label>
          <input v-model="pw2" type="password" autocomplete="new-password" placeholder="Wiederholen">
        </div>

        <button class="btn btn-primary" type="submit" :disabled="laeuft">{{ titel }}</button>
      </form>

      <template v-if="auth.modus === 'login' || auth.modus === 'signup'">
        <div class="trenner"><span>oder</span></div>
        <button class="btn-google" type="button" :disabled="laeuft" @click="mitGoogle">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.700v5.6h7.1c4.2-3.8 6.6-9.5 6.6-16.3z"/>
            <path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.6c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.4-9.1H4.2v5.8C7.8 41.1 15.3 46 24 46z"/>
            <path fill="#FBBC05" d="M11.6 28c-.4-1.3-.7-2.6-.7-4s.3-2.7.7-4v-5.8H4.2C2.8 17.1 2 20.4 2 24s.8 6.9 2.2 9.8l7.4-5.8z"/>
            <path fill="#EA4335" d="M24 10.9c3.3 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.3 30 2 24 2 15.3 2 7.8 6.9 4.2 14.2l7.4 5.8c1.7-5.2 6.6-9.1 12.4-9.1z"/>
          </svg>
          Mit Google anmelden
        </button>
      </template>

      <button class="link-btn" v-if="auth.modus === 'login'" @click="setzeModus('forgot')">Passwort vergessen?</button>
      <button class="link-btn" v-if="auth.modus === 'forgot'" @click="setzeModus('login')">Zurück zur Anmeldung</button>

      <p id="loginMsg" v-if="meldung" :class="{ok: meldung.gut}">{{ meldung.text }}</p>
      <div id="loginVersion">v{{ APP_VERSION }} · Stand {{ APP_BUILD }}</div>
    </div>
  </div>
</template>

<style scoped>
.pw-hinweis{font-size:11.5px;line-height:1.45;color:var(--muted);margin:6px 2px 0}
.trenner{display:flex;align-items:center;gap:10px;margin:16px 0 12px;
  font-size:12px;color:var(--muted)}
.trenner::before,.trenner::after{content:"";flex:1;height:1px;background:var(--border)}
.btn-google{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;
  padding:11px 14px;border:1px solid var(--border);border-radius:11px;background:var(--surface);
  color:var(--text);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;
  transition:border-color .15s,background .15s}
.btn-google:hover:not(:disabled){border-color:var(--accent)}
.btn-google:disabled{opacity:.6;cursor:default}
</style>
