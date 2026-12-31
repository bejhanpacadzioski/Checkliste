<script setup>
import {ref} from "vue";
import {KATEGORIEN} from "../stores/trips.js";

const props = defineProps({
  posten: {type: Object, default: null},
  vorgabeKategorie: {type: String, default: "accommodation"}
});
const emit = defineEmits(["abbrechen", "speichern"]);

const p = props.posten;
const tag = w => (w ? String(w).slice(0, 10) : "");

const f = ref({
  category: p?.category || props.vorgabeKategorie,
  name: p?.name || "",
  provider: p?.provider || "",
  price: p?.price ?? "",
  currency: p?.currency || "CHF",
  date_from: tag(p?.date_from),
  date_to: tag(p?.date_to),
  persons: p?.persons ?? "",
  booking_deadline: tag(p?.booking_deadline),
  url: p?.url || "",
  notes: p?.notes || ""
});
const fehler = ref("");

function absenden() {
  const name = f.value.name.trim();
  if (!name) { fehler.value = "Bitte einen Namen eingeben."; return; }
  emit("speichern", {
    category: f.value.category,
    name,
    provider: f.value.provider.trim() || null,
    price: f.value.price === "" ? null : Number(f.value.price),
    currency: f.value.currency.trim() || "CHF",
    date_from: f.value.date_from || null,
    date_to: f.value.date_to || null,
    persons: f.value.persons === "" ? null : parseInt(f.value.persons, 10),
    booking_deadline: f.value.booking_deadline || null,
    url: f.value.url.trim() || null,
    notes: f.value.notes.trim() || null
  });
}
</script>

<template>
  <form class="tf" @submit.prevent="absenden">
    <h3>{{ posten ? 'Angebot bearbeiten' : 'Neues Angebot' }}</h3>

    <label>Kategorie
      <select v-model="f.category">
        <option v-for="(m, k) in KATEGORIEN" :key="k" :value="k">{{ m.icon }} {{ m.label }}</option>
      </select>
    </label>

    <label>Name*<input v-model="f.name" required maxlength="200"></label>
    <label>Anbieter<input v-model="f.provider" maxlength="200" placeholder="z.B. Booking.com"></label>

    <div class="zwei" style="grid-template-columns:2fr 1fr">
      <label>Preis<input v-model="f.price" type="number" min="0" step="0.01" inputmode="decimal"></label>
      <label>Währung<input v-model="f.currency" maxlength="3"></label>
    </div>

    <div class="zwei">
      <label>Datum von<input v-model="f.date_from" type="date"></label>
      <label>Datum bis<input v-model="f.date_to" type="date"></label>
    </div>

    <div class="zwei">
      <label>Personen<input v-model="f.persons" type="number" min="1" inputmode="numeric"></label>
      <label>Buchungsfrist<input v-model="f.booking_deadline" type="date"></label>
    </div>

    <label>Link zum Angebot<input v-model="f.url" type="url" inputmode="url" placeholder="https://…"></label>
    <label>Notizen<input v-model="f.notes" maxlength="500"></label>

    <p v-if="fehler" class="fehler">{{ fehler }}</p>

    <div class="tf-knoepfe">
      <button type="button" class="btn btn-ghost btn-sm" @click="emit('abbrechen')">Abbrechen</button>
      <button type="submit" class="btn btn-primary btn-sm">Speichern</button>
    </div>
  </form>
</template>

<style scoped>
.tf{padding:20px;display:flex;flex-direction:column;gap:12px}
.tf h3{font-size:18px;font-weight:700;margin:0 0 4px}
label{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
input,select{display:block;width:100%;margin-top:5px;padding:9px 11px;border:1px solid var(--border);
  border-radius:9px;background:var(--bg);color:var(--text);font:inherit;font-size:14px;
  text-transform:none;letter-spacing:normal;font-weight:400}
.zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fehler{color:var(--danger);font-size:13px;margin:0}
.tf-knoepfe{display:flex;gap:8px;justify-content:flex-end;margin-top:4px}
</style>
