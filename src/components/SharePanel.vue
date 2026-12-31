<script setup>
import {ref, watch} from "vue";
import {useSharing} from "../stores/sharing.js";
import NavIcon from "./NavIcon.vue";

const sharing = useSharing();
const email = ref("");
const recht = ref("read");

watch(() => sharing.offenFuer, v => { if (v) { email.value = ""; recht.value = "read"; } });

async function hinzufuegen() {
  const fehler = await sharing.teile(email.value, recht.value);
  if (!fehler) email.value = "";
}
</script>

<template>
  <div id="shareOverlay" :class="{open: !!sharing.offenFuer}" @click.self="sharing.schliesse()">
    <div id="sharePanel" v-if="sharing.offenFuer">
      <div class="share-head">
        <button class="icon-btn" aria-label="Schliessen" @click="sharing.schliesse()"><NavIcon name="close" :size="20" /></button>
        <h2>Checkliste teilen</h2>
      </div>

      <!-- Die frühere Fassung schlug beim Tippen Adressen vor, mit denen
           schon einmal geteilt wurde. Das ist bequem, verrät aber fremde
           Adressen. Jetzt wird die Adresse vollständig eingegeben. -->
      <p class="share-hint">
        Gib die E-Mail-Adresse der Person ein. Teilen ist nur mit Personen möglich,
        die bereits ein Konto haben.
      </p>

      <form @submit.prevent="hinzufuegen">
        <div class="form-group">
          <label>E-Mail-Adresse</label>
          <input v-model="email" type="email" inputmode="email" autocomplete="off"
                 autocapitalize="none" spellcheck="false" placeholder="name@beispiel.ch">
        </div>
        <div class="form-group">
          <label>Berechtigung</label>
          <select v-model="recht">
            <option value="read">Lesen — nur ansehen</option>
            <option value="edit">Bearbeiten — Einträge abhaken, hinzufügen, ändern</option>
            <option value="full">Vollen Zugriff — zusätzlich löschen und weitergeben</option>
          </select>
        </div>
        <button class="btn btn-primary" type="submit" style="width:100%" :disabled="sharing.laedt">
          Freigabe hinzufügen
        </button>
      </form>

      <p v-if="sharing.meldung" class="share-msg" :class="sharing.meldung.art">{{ sharing.meldung.text }}</p>

      <h3 class="share-sub">Aktive Freigaben</h3>
      <div v-if="sharing.laedt && !sharing.freigaben.length" style="display:flex;justify-content:center;padding:16px">
        <div class="spinner"></div>
      </div>
      <p v-else-if="!sharing.freigaben.length" style="font-size:13px;color:var(--muted)">Noch keine Freigaben.</p>
      <div v-else>
        <div v-for="f in sharing.freigaben" :key="f.id" class="share-row">
          <div class="share-person">
            <span class="share-name">{{ f.profil?.display_name || f.profil?.email || 'Unbekannt' }}</span>
            <span class="share-mail" v-if="f.profil?.email">{{ f.profil.email }}</span>
          </div>
          <select :value="f.permission" @change="e => sharing.aendereRecht(f.id, e.target.value)">
            <option value="read">Lesen</option>
            <option value="edit">Bearbeiten</option>
            <option value="full">Vollen Zugriff</option>
          </select>
          <button class="icon-btn" aria-label="Freigabe entfernen" @click="sharing.entferne(f.id)">
            <NavIcon name="trash" :size="14" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
#shareOverlay{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:150;opacity:0;pointer-events:none;transition:opacity .2s ease}
#shareOverlay.open{opacity:1;pointer-events:auto}
#sharePanel{position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);background:var(--surface);
  border-left:1px solid var(--border);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;
  z-index:151;overflow-y:auto;padding:24px}
.share-head{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.share-head h2{font-size:18px;font-weight:700;flex:1}
.share-hint{font-size:13px;color:var(--muted);margin-bottom:16px;line-height:1.45}
.share-msg{font-size:13px;margin:12px 0;line-height:1.45}
.share-msg.ok{color:var(--success)}
.share-msg.fehler{color:var(--danger)}
.share-sub{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin:20px 0 8px}
.share-row{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--border)}
.share-person{flex:1;min-width:0;display:flex;flex-direction:column}
.share-name{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.share-mail{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
