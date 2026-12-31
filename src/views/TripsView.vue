<script setup>
import {ref, onMounted, computed} from "vue";
import {useTrips, KATEGORIEN, STATUS} from "../stores/trips.js";
import {useUi} from "../stores/ui.js";
import {fmtD, safeUrl} from "../lib/format.js";
import NavIcon from "../components/NavIcon.vue";
import TripItemForm from "../components/TripItemForm.vue";
import RatingPicker from "../components/RatingPicker.vue";

/* Eine Reise sammelt Angebote — Unterkunft, Flüge, Aktivitäten — mit
   Preis, Frist und Link. Jedes Angebot kann von allen Beteiligten
   bewertet werden, damit die Entscheidung nachvollziehbar wird. */
const t = useTrips();
const ui = useUi();

const formOffen = ref(false);
const bearbeiteter = ref(null);
const vorgabeKategorie = ref("accommodation");
const bewertet = ref(null);

onMounted(() => t.lade());

const summenText = computed(() => Object.entries(t.gebuchteSumme)
  .map(([w, b]) => b.toLocaleString("de-CH", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " " + w)
  .join(" + "));

async function neueReise() {
  const titel = await ui.frageText({
    titel: "Neue Reise", input: {label: "Titel", placeholder: "z.B. Südtirol im Mai"}
  });
  if (!titel) return;
  ui.zeigeLader("Erstelle…");
  const r = await t.erstelleReise({title: titel});
  ui.schliesseLader();
  if (r) t.oeffne(r); else ui.zeigeToast("Reise konnte nicht erstellt werden");
}

async function benenneReise(reise) {
  const titel = await ui.frageText({titel: "Reise umbenennen", input: {label: "Titel", value: reise.title}});
  if (!titel || titel === reise.title) return;
  if (!await t.speichereReise(reise.id, {title: titel})) ui.zeigeToast("Speichern fehlgeschlagen");
}

async function loescheReise(reise) {
  const ok = await ui.frage({
    titel: "Reise löschen?",
    sub: "„" + reise.title + "“ wird entfernt. Die erfassten Angebote bleiben der Reise zugeordnet.",
    confirmLabel: "Löschen", danger: true
  });
  if (!ok) return;
  ui.zeigeToast(await t.loescheReise(reise.id) ? "Reise gelöscht" : "Löschen fehlgeschlagen");
}

function neuesAngebot(kategorie) {
  bearbeiteter.value = null;
  vorgabeKategorie.value = kategorie || "accommodation";
  formOffen.value = true;
}
function bearbeite(p) { bearbeiteter.value = p; formOffen.value = true; }

async function speicherePosten(felder) {
  ui.zeigeLader("Speichere…");
  const ok = await t.speicherePosten({...felder, trip_id: t.offen.id}, bearbeiteter.value?.id || null);
  ui.schliesseLader();
  if (ok) { formOffen.value = false; ui.zeigeToast(bearbeiteter.value ? "Gespeichert" : "Angebot hinzugefügt"); }
  else ui.zeigeToast("Speichern fehlgeschlagen");
}

async function loeschePosten(p) {
  const sicherung = await t.loeschePosten(p);
  if (!sicherung) { ui.zeigeToast("Löschen fehlgeschlagen"); return; }
  ui.zeigeToastMitAktion("„" + p.name + "“ gelöscht", "Rückgängig",
    () => t.stellePostenWiederHer(sicherung));
}

async function speichereBewertung({note, kommentar}) {
  const ok = await t.speichereBewertung(bewertet.value.id, note, kommentar);
  bewertet.value = null;
  ui.zeigeToast(ok ? "Bewertung gespeichert" : "Bewertung konnte nicht gespeichert werden");
}

/* Eine Buchungsfrist, die in weniger als sieben Tagen abläuft, wird
   hervorgehoben — das ist der Grund, warum man die Frist erfasst. */
function fristLage(p) {
  if (!p.booking_deadline) return "";
  const tage = Math.ceil((new Date(p.booking_deadline) - new Date()) / 86400000);
  if (tage < 0) return "abgelaufen";
  if (tage <= 7) return "bald";
  return "";
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Reisen</h1>
        <p class="page-sub">{{ t.liste.length ? t.liste.length + ' Reise' + (t.liste.length === 1 ? '' : 'n') : '' }}</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="neueReise"><NavIcon name="plus" :size="14" />Neu</button>
    </div>

    <div v-if="t.laedt" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <div v-else-if="!t.liste.length" class="empty-state">
      <div class="empty-icon">✈️</div>
      <div class="empty-title">Noch keine Reisen</div>
      <div class="empty-sub">Lege eine Reise an und sammle Angebote, um sie zu vergleichen.</div>
      <button class="btn btn-primary" @click="neueReise">Reise anlegen</button>
    </div>

    <template v-else>
      <div class="cl-grid">
        <div v-for="r in t.liste" :key="r.id" class="cl-card"
             :class="{aktiv: t.offen && t.offen.id === r.id}" @click="t.oeffne(r)">
          <div class="cl-body">
            <div class="cl-title">{{ r.title }}</div>
            <div class="cl-desc">{{ r.destination || r.description || 'Kein Ziel hinterlegt' }}</div>
            <div class="cl-meta"><span class="cl-date">angelegt am {{ fmtD(r.created_at) }}</span></div>
            <div class="cl-actions" @click.stop>
              <button @click="benenneReise(r)">Umbenennen</button>
              <button @click="loescheReise(r)">Löschen</button>
            </div>
          </div>
        </div>
      </div>

      <section v-if="t.offen" class="reise">
        <div class="page-header">
          <div>
            <h2 class="page-title" style="font-size:19px">{{ t.offen.title }}</h2>
            <p class="page-sub">
              {{ t.posten.length }} Angebot{{ t.posten.length === 1 ? '' : 'e' }}
              <template v-if="summenText"> · gebucht für {{ summenText }}</template>
            </p>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary btn-sm" @click="neuesAngebot()">
              <NavIcon name="plus" :size="14" />Angebot
            </button>
            <button class="btn btn-ghost btn-sm" @click="t.schliesse()">Schliessen</button>
          </div>
        </div>

        <div v-if="t.laedtDetail" style="display:flex;justify-content:center;padding:28px"><div class="spinner"></div></div>

        <p v-else-if="!t.posten.length" style="font-size:13.5px;color:var(--muted)">
          Noch keine Angebote erfasst. Trage das erste ein, um zu vergleichen.
        </p>

        <div v-for="g in t.nachKategorie" :key="g.schluessel" class="kat">
          <div class="kat-kopf">
            <span>{{ g.icon }} {{ g.label }}</span>
            <button class="btn-plain" @click="neuesAngebot(g.schluessel)">+ hinzufügen</button>
          </div>

          <article v-for="p in g.posten" :key="p.id" class="angebot">
            <div class="a-haupt">
              <div class="a-name">
                {{ p.name }}
                <span class="a-status" :style="{color: (STATUS[p.status] || STATUS.open).farbe}">
                  {{ (STATUS[p.status] || STATUS.open).label }}
                </span>
              </div>
              <div class="a-zeile">
                <span v-if="p.provider">{{ p.provider }}</span>
                <span v-if="p.price">{{ Number(p.price).toLocaleString('de-CH') }} {{ p.currency || 'CHF' }}</span>
                <span v-if="p.persons">{{ p.persons }} Pers.</span>
                <span v-if="p.date_from">{{ fmtD(p.date_from) }}<template v-if="p.date_to">–{{ fmtD(p.date_to) }}</template></span>
                <span v-if="p.booking_deadline" class="frist" :class="fristLage(p)">
                  Frist {{ fmtD(p.booking_deadline) }}
                </span>
              </div>
              <div v-if="p.notes" class="a-notiz">{{ p.notes }}</div>
              <a v-if="safeUrl(p.url)" class="a-link" :href="safeUrl(p.url)" target="_blank" rel="noopener noreferrer">Angebot öffnen</a>
            </div>

            <div class="a-rechts">
              <button class="a-note" :title="t.schnitt(p.id) ? 'Durchschnitt aller Bewertungen' : 'Noch nicht bewertet'"
                      @click="bewertet = p">
                <span v-if="t.schnitt(p.id)">★ {{ t.schnitt(p.id) }}</span>
                <span v-else>☆ bewerten</span>
              </button>
              <select :value="p.status || 'open'" aria-label="Status"
                      @change="e => t.setzeStatus(p, e.target.value)">
                <option v-for="(s, k) in STATUS" :key="k" :value="k">{{ s.label }}</option>
              </select>
              <div class="a-aktionen">
                <button class="icon-btn" aria-label="Bearbeiten" @click="bearbeite(p)"><NavIcon name="pencil" :size="13" /></button>
                <button class="icon-btn" aria-label="Löschen" @click="loeschePosten(p)"><NavIcon name="trash" :size="13" /></button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </template>

    <div v-if="formOffen" class="overlay" @click.self="formOffen = false">
      <div class="fenster">
        <TripItemForm :posten="bearbeiteter" :vorgabe-kategorie="vorgabeKategorie"
                      @abbrechen="formOffen = false" @speichern="speicherePosten" />
      </div>
    </div>

    <div v-if="bewertet" class="overlay" @click.self="bewertet = null">
      <div class="fenster" style="max-width:420px">
        <RatingPicker :vorhanden="t.eigeneBewertung(bewertet.id)"
                      @abbrechen="bewertet = null" @speichern="speichereBewertung" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.cl-card.aktiv{border-color:var(--accent)}
.reise{margin-top:26px;padding-top:18px;border-top:1px solid var(--border)}
.kat{margin-bottom:18px}
.kat-kopf{display:flex;align-items:center;justify-content:space-between;
  font-size:13px;font-weight:700;margin-bottom:6px}
.kat-kopf .btn-plain{font-size:12px;color:var(--muted)}
.angebot{display:flex;gap:14px;align-items:flex-start;padding:11px 0;border-bottom:1px solid var(--border)}
.a-haupt{flex:1;min-width:0}
.a-name{font-size:14.5px;font-weight:620;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.a-status{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.a-zeile{display:flex;flex-wrap:wrap;gap:10px;font-size:12.5px;color:var(--muted);margin-top:2px}
.frist.bald{color:#f59e0b;font-weight:600}
.frist.abgelaufen{color:var(--danger);font-weight:600}
.a-notiz{font-size:12.5px;color:var(--muted);margin-top:3px}
.a-link{display:inline-block;font-size:12.5px;color:var(--accent);margin-top:3px}
.a-rechts{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0}
.a-note{background:none;border:1px solid var(--border);border-radius:999px;padding:3px 9px;
  font:inherit;font-size:12px;color:var(--fg);cursor:pointer;white-space:nowrap}
.a-note:hover{border-color:var(--accent)}
.a-rechts select{padding:3px 6px;border:1px solid var(--border);border-radius:7px;
  background:var(--bg);color:var(--fg);font:inherit;font-size:12px}
.a-aktionen{display:flex;gap:2px}
.overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:60;
  display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto}
.fenster{background:var(--card);border-radius:var(--r);width:100%;max-width:520px;
  box-shadow:0 20px 60px rgba(0,0,0,.25)}
@media(max-width:640px){
  .overlay{padding:0}.fenster{max-width:none;min-height:100%;border-radius:0}
  .angebot{flex-direction:column;gap:8px}
  .a-rechts{flex-direction:row;align-items:center;align-self:stretch;justify-content:space-between}
}
</style>
