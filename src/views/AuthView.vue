<script setup>
import {ref, computed} from "vue";
import {useAuth} from "../stores/auth.js";
import {APP_VERSION, APP_BUILD} from "../lib/version.js";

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
</script>

<template>
  <div id="loginScreen" class="show">
    <div class="login-box">
      <div class="login-logo">
        <svg viewBox="0 0 44 44" fill="none" style="width:44px;height:44px">
          <rect width="44" height="44" rx="12" fill="url(#llg)"/>
          <path d="M14 22h6m0 0 4-6 4 6M20 22v6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <defs><linearGradient id="llg" x1="0" y1="0" x2="44" y2="44"><stop stop-color="#6366f1"/><stop offset="1" stop-color="#818cf8"/></linearGradient></defs>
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
        </div>

        <div class="form-group" v-if="auth.modus === 'signup' || auth.modus === 'recovery'">
          <label>Passwort bestätigen</label>
          <input v-model="pw2" type="password" autocomplete="new-password" placeholder="Wiederholen">
        </div>

        <button class="btn btn-primary" type="submit" :disabled="laeuft">{{ titel }}</button>
      </form>

      <button class="link-btn" v-if="auth.modus === 'login'" @click="setzeModus('forgot')">Passwort vergessen?</button>
      <button class="link-btn" v-if="auth.modus === 'forgot'" @click="setzeModus('login')">Zurück zur Anmeldung</button>

      <p id="loginMsg" v-if="meldung" :class="{ok: meldung.gut}">{{ meldung.text }}</p>
      <div id="loginVersion">v{{ APP_VERSION }} · Stand {{ APP_BUILD }}</div>
    </div>
  </div>
</template>
