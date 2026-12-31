<script setup>
import {ref, onMounted} from "vue";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "../stores/auth.js";
import {useUi} from "../stores/ui.js";
import {fmtD} from "../lib/format.js";
import NavIcon from "../components/NavIcon.vue";

/* Reisen sind der kleinere Bereich: eine Reise sammelt Angebote
   (Unterkunft, Flug, Aktivität) mit Preis und Link. Die Daten werden
   hier direkt geladen statt über einen eigenen Store — es gibt nur
   diese eine Ansicht darauf. */
const auth = useAuth();
const ui = useUi();
const reisen = ref([]);
const laedt = ref(true);
const offen = ref(null);
const posten = ref([]);

async function lade() {
  laedt.value = true;
  try {
    const {data} = await supabase.from("trips").select("*").is("deleted_at", null)
      .order("created_at", {ascending: false});
    reisen.value = data || [];
  } finally { laedt.value = false; }
}
onMounted(lade);

async function oeffne(t) {
  offen.value = t;
  const {data} = await supabase.from("trip_items").select("*").eq("trip_id", t.id).order("created_at");
  posten.value = data || [];
}

async function neueReise() {
  const titel = await ui.frageText({titel: "Neue Reise", input: {label: "Titel", placeholder: "z.B. Südtirol im Mai"}});
  if (!titel) return;
  const {data} = await supabase.from("trips").insert({
    title: titel, owner_id: auth.user.id, organization_id: auth.orgId
  }).select().single();
  await lade();
  if (data) oeffne(data);
}

async function loescheReise(t) {
  const ok = await ui.frage({titel: "Reise löschen?", sub: "„" + t.title + "“ und alle Angebote werden gelöscht.",
    confirmLabel: "Löschen", danger: true});
  if (!ok) return;
  await supabase.from("trip_items").delete().eq("trip_id", t.id);
  await supabase.from("trips").delete().eq("id", t.id);
  if (offen.value?.id === t.id) offen.value = null;
  await lade();
  ui.zeigeToast("Reise gelöscht");
}

async function loeschePosten(p) {
  const sicherung = {...p};
  posten.value = posten.value.filter(x => x.id !== p.id);
  const r = await supabase.from("trip_items").delete().eq("id", p.id);
  if (r.error) { posten.value.push(sicherung); return; }
  ui.zeigeToastMitAktion("„" + (p.title || 'Angebot') + "“ gelöscht", "Rückgängig", async () => {
    const ins = await supabase.from("trip_items").insert(sicherung);
    if (!ins.error) posten.value.push(sicherung);
  });
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Reisen</h1>
        <p class="page-sub">{{ reisen.length ? reisen.length + ' Reise' + (reisen.length === 1 ? '' : 'n') : '' }}</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="neueReise"><NavIcon name="plus" :size="14" />Neu</button>
    </div>

    <div v-if="laedt" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <div v-else-if="!reisen.length" class="empty-state">
      <div class="empty-icon">✈️</div>
      <div class="empty-title">Noch keine Reisen</div>
      <div class="empty-sub">Erstelle eine Reise und sammle Angebote dazu.</div>
      <button class="btn btn-primary" @click="neueReise">Reise anlegen</button>
    </div>

    <template v-else>
      <div class="cl-grid">
        <div v-for="t in reisen" :key="t.id" class="cl-card" @click="oeffne(t)">
          <div class="cl-body">
            <div class="cl-title">{{ t.title }}</div>
            <div class="cl-desc">{{ t.description || 'Keine Beschreibung' }}</div>
            <div class="cl-meta">
              <span class="cl-date">{{ fmtD(t.created_at) }}</span>
            </div>
            <div class="cl-actions" @click.stop>
              <button @click="loescheReise(t)">Löschen</button>
            </div>
          </div>
        </div>
      </div>

      <section v-if="offen" style="margin-top:26px">
        <div class="page-header">
          <div><h2 class="page-title" style="font-size:19px">{{ offen.title }}</h2>
            <p class="page-sub">{{ posten.length }} Angebot{{ posten.length === 1 ? '' : 'e' }}</p></div>
          <button class="btn btn-ghost btn-sm" @click="offen = null">Schliessen</button>
        </div>
        <p v-if="!posten.length" style="font-size:13px;color:var(--muted)">Noch keine Angebote erfasst.</p>
        <div v-for="p in posten" :key="p.id" class="trip-row">
          <div style="flex:1;min-width:0">
            <strong>{{ p.title }}</strong>
            <span>{{ p.category || '' }}{{ p.price ? ' · ' + p.price : '' }}</span>
          </div>
          <button class="icon-btn" aria-label="Angebot löschen" @click="loeschePosten(p)"><NavIcon name="trash" :size="14" /></button>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.trip-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}
.trip-row strong{display:block;font-size:14.5px;font-weight:600}
.trip-row span{display:block;font-size:12.5px;color:var(--muted)}
</style>
