<script setup>
import {ref, watch, onMounted, onUnmounted} from "vue";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {fmtD, pct} from "../lib/format.js";
import ProgressRing from "../components/ProgressRing.vue";
import NavIcon from "../components/NavIcon.vue";
import ImportPanel from "../components/ImportPanel.vue";

const cl = useChecklists();
const ui = useUi();
const sucheRoh = ref(cl.suche);
const archivOffen = ref(false);
const papierkorbOffen = ref(false);
const importOffen = ref(false);
let timer = null;

/* Welches Karten-Menü offen ist. Nur eines zur Zeit, und ein Klick
   irgendwo sonst schliesst es — sonst bliebe es beim Weiterscrollen
   stehen. */
const menuOffen = ref(null);

const RECHT_NAMEN = {read: "Lesen", edit: "Bearbeiten", full: "Vollen Zugriff"};
const rechtName = r => RECHT_NAMEN[r] || r;
/* Eigene Listen tragen kein _recht — da ist man Besitzer. */
const darfVerwalten = c => !c._recht || c._recht === "full";
function menu(id, ev) {
  ev.stopPropagation();
  menuOffen.value = menuOffen.value === id ? null : id;
}
function menuZu() { menuOffen.value = null; }
function aufTaste(e) { if (e.key === "Escape") menuZu(); }
onMounted(() => {
  document.addEventListener("click", menuZu);
  document.addEventListener("keydown", aufTaste);
});
onUnmounted(() => {
  document.removeEventListener("click", menuZu);
  document.removeEventListener("keydown", aufTaste);
});

/* Erst nach einer kurzen Pause suchen: sonst eine Abfrage je Tastendruck. */
watch(sucheRoh, v => {
  clearTimeout(timer);
  timer = setTimeout(() => cl.setzeSuche(v.trim()), 260);
});

function fortschritt(id) {
  const f = cl.fortschritt[id] || {erledigt: 0, gesamt: 0};
  return {...f, prozent: pct(f.erledigt, f.gesamt)};
}

async function neu() {
  const titel = await ui.frageText({titel: "Neue Checkliste", input: {label: "Titel", placeholder: "z.B. Päckliste Ferien"}});
  if (!titel) return;
  const erstellt = await cl.erstelle(titel);
  if (erstellt) cl.oeffne(erstellt.id);
}

/* App.vue ruft das auf, wenn aus dem Onboarding heraus "Leere
   Checkliste" gewählt wurde. */
defineExpose({neu});

async function duplizieren(c) {
  const titel = await ui.frageText({
    titel: "Checkliste duplizieren",
    sub: "Kategorien und Einträge werden kopiert, die Haken zurückgesetzt.",
    input: {label: "Name", value: c.title + " Kopie"}
  });
  if (!titel) return;
  ui.zeigeLader("Dupliziere…");
  const neu = await cl.dupliziere(c.id, titel);
  ui.schliesseLader();
  ui.zeigeToast(neu ? "Dupliziert" : "Duplizieren fehlgeschlagen");
}

async function alsVorlage(c) {
  const titel = await ui.frageText({
    titel: "Als Vorlage speichern",
    sub: "Die Checkliste wird als wiederverwendbare Vorlage kopiert.",
    input: {label: "Name der Vorlage", value: c.title}
  });
  if (!titel) return;
  ui.zeigeLader("Erstelle Vorlage…");
  const ok = await cl.alsVorlageSpeichern(c.id, titel);
  ui.schliesseLader();
  ui.zeigeToast(ok ? "Vorlage erstellt" : "Vorlage konnte nicht erstellt werden");
}

async function archivieren(c) {
  const ok = await ui.frage({
    titel: "Archivieren?",
    sub: "„" + c.title + "“ wird ausgeblendet. Im Archiv lässt sie sich jederzeit zurückholen.",
    confirmLabel: "Archivieren"
  });
  if (!ok) return;
  ui.zeigeLader("Archiviere…");
  await cl.archiviere(c.id);
  ui.schliesseLader();
  ui.zeigeToast("Archiviert");
}

async function archivOeffnen() {
  archivOffen.value = true;
  await cl.ladeArchiv();
}

/* Löschen fragt nicht mehr nach. Es ist umkehrbar geworden, und ein
   Dialog, den man gewohnheitsmässig wegklickt, schützt ohnehin nicht —
   der Weg zurück schon. */
async function loeschen(c) {
  const ok = await cl.inDenPapierkorb(c.id);
  if (!ok) { ui.zeigeToast("Konnte nicht gelöscht werden"); return; }
  ui.zeigeToastMitAktion("„" + c.title + "“ in den Papierkorb", "Rückgängig",
    () => cl.ausPapierkorb(c.id));
}

/* Eine Freigabe an sich selbst beenden. Rückfrage, weil man sie nicht
   selbst wiederherstellen kann — das kann nur, wer geteilt hat. */
async function freigabeBeenden(c) {
  const ok = await ui.frage({
    titel: "Freigabe beenden?",
    sub: "„" + c.title + "“ verschwindet aus deiner Übersicht. Die Checkliste selbst "
       + "bleibt bei " + (c._besitzer || "der Besitzerin oder dem Besitzer")
       + ". Zurückholen kann nur, wer sie geteilt hat.",
    confirmLabel: "Beenden", danger: true
  });
  if (!ok) return;
  if (await cl.verlasseFreigabe(c.id)) ui.zeigeToast("Freigabe beendet");
  else ui.zeigeToast("Die Freigabe konnte nicht beendet werden");
}

async function papierkorbOeffnen() {
  papierkorbOffen.value = true;
  await cl.ladePapierkorb();
}

async function zurueckholen(c) {
  const ok = await cl.ausPapierkorb(c.id);
  ui.zeigeToast(ok ? "„" + c.title + "“ ist zurück" : "Konnte nicht zurückgeholt werden");
}

async function wirklichLoeschen(c) {
  const ok = await ui.frage({
    titel: "Endgültig löschen?",
    sub: "„" + c.title + "“ wird samt aller Kategorien und Einträge unwiderruflich entfernt. "
       + "Das lässt sich nicht rückgängig machen.",
    confirmLabel: "Endgültig löschen", danger: true
  });
  if (!ok) return;
  ui.zeigeLader("Lösche…");
  await cl.endgueltigLoeschen(c.id);
  ui.schliesseLader();
  ui.zeigeToast("Endgültig gelöscht");
}

async function papierkorbLeeren() {
  const n = cl.papierkorb.length;
  const ok = await ui.frage({
    titel: "Papierkorb leeren?",
    sub: n + (n === 1 ? " Checkliste wird" : " Checklisten werden") + " unwiderruflich entfernt.",
    confirmLabel: "Leeren", danger: true
  });
  if (!ok) return;
  ui.zeigeLader("Lösche…");
  await cl.leerePapierkorb();
  ui.schliesseLader();
  ui.zeigeToast("Papierkorb geleert");
}
</script>

<template>
  <div>
    <div class="kopf">
      <div class="kopf-text">
        <h1 class="page-title">Checklisten</h1>
        <p class="page-sub">
          <template v-if="cl.tab === 'shared'">{{ cl.gesamt ? cl.gesamt + ' geteilt mit mir' : '' }}</template>
          <template v-else-if="cl.suche">{{ cl.liste.length }} von {{ cl.gesamt }} Treffern</template>
          <template v-else-if="cl.gesamt">{{ cl.gesamt }} Checklist{{ cl.gesamt !== 1 ? 'en' : 'e' }}</template>
        </p>
      </div>
      <div class="kopf-tasten">
        <button class="btn btn-ghost btn-sm" @click="importOffen = true">
          <NavIcon name="download" :size="14" /><span>Importieren</span>
        </button>
        <button class="btn btn-primary btn-sm" @click="neu">
          <NavIcon name="plus" :size="14" /><span>Neu</span>
        </button>
      </div>
    </div>

    <div class="cl-tabs">
      <button class="cl-tab" :class="{active: cl.tab === 'mine'}" @click="cl.setzeTab('mine')">Meine</button>
      <button class="cl-tab" :class="{active: cl.tab === 'shared'}" @click="cl.setzeTab('shared')">Geteilt mit mir</button>
    </div>

    <div class="suchzeile" v-if="cl.tab === 'mine'">
      <NavIcon name="search" :size="16" />
      <input v-model="sucheRoh" type="search" placeholder="Checkliste suchen…" aria-label="Checkliste suchen">
      <button v-if="sucheRoh" class="such-weg" aria-label="Suche leeren" @click="sucheRoh = ''">×</button>
    </div>

    <div v-if="cl.laedtListe" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

    <template v-else>
      <div v-if="!cl.liste.length" class="empty-state">
        <template v-if="cl.tab === 'shared'">
          <div class="empty-icon">🤝</div>
          <div class="empty-title">Keine geteilten Listen</div>
          <div class="empty-sub">Noch hat niemand eine Checkliste mit dir geteilt.</div>
        </template>
        <template v-else-if="cl.suche">
          <div class="empty-icon">🔍</div>
          <div class="empty-title">Keine Treffer</div>
          <div class="empty-sub">Für „{{ cl.suche }}“ wurde nichts gefunden.</div>
          <button class="btn btn-ghost" @click="sucheRoh = ''">Suche zurücksetzen</button>
        </template>
        <template v-else>
          <div class="empty-icon">📋</div>
          <div class="empty-title">Noch keine Checkliste</div>
          <div class="empty-sub">Lege deine erste an — oder starte von einer Vorlage.</div>
          <button class="btn btn-primary" @click="neu">Checkliste anlegen</button>
        </template>
      </div>

      <div v-else class="cl-grid">
        <div v-for="c in cl.liste" :key="c.id" class="cl-card"
             :class="{'menu-auf': menuOffen === c.id}" @click="cl.oeffne(c.id)">
          <!-- Ein Menü statt vier Knöpfe: die Karte bleibt ruhig, und
               Löschen bekommt nicht mehr Gewicht als Duplizieren. -->
          <div class="karten-menu" @click.stop>
            <button class="menu-knopf" :class="{auf: menuOffen === c.id}"
                    :aria-label="'Aktionen für ' + c.title" :aria-expanded="menuOffen === c.id"
                    @click="ev => menu(c.id, ev)">
              <NavIcon name="more" :size="18" />
            </button>
            <div v-if="menuOffen === c.id" class="menu-liste" role="menu">
              <button role="menuitem" @click="menuZu(); duplizieren(c)">
                <NavIcon name="copy" :size="14" />Duplizieren
              </button>
              <button role="menuitem" @click="menuZu(); alsVorlage(c)">
                <NavIcon name="template" :size="14" />Als Vorlage speichern
              </button>
              <button v-if="darfVerwalten(c)" role="menuitem" @click="menuZu(); archivieren(c)">
                <NavIcon name="archive" :size="14" />Archivieren
              </button>
              <div v-if="darfVerwalten(c)" class="menu-strich"></div>
              <button v-if="darfVerwalten(c)" role="menuitem" class="gefahr" @click="menuZu(); loeschen(c)">
                <NavIcon name="trash" :size="14" />In den Papierkorb
              </button>
              <!-- Geteilte Listen: man kann die Freigabe an sich beenden.
                   Die Liste selbst gehört jemand anderem und bleibt. -->
              <template v-if="c._recht">
                <div class="menu-strich"></div>
                <button role="menuitem" class="gefahr" @click="menuZu(); freigabeBeenden(c)">
                  <NavIcon name="close" :size="14" />Freigabe beenden
                </button>
              </template>
            </div>
          </div>
          <div class="cl-ring"><ProgressRing :pct="fortschritt(c.id).prozent" /></div>
          <div class="cl-body">
            <div class="cl-title"><span v-if="c.icon" class="cl-sym">{{ c.icon }}</span>{{ c.title }}</div>
            <div class="cl-desc">{{ c.description || 'Keine Beschreibung' }}</div>
            <div class="cl-meta">
              <span>{{ fortschritt(c.id).erledigt }}/{{ fortschritt(c.id).gesamt }} erledigt</span>
              <span v-if="c._recht" class="badge">{{ rechtName(c._recht) }}</span>
              <span v-if="c._besitzer" class="badge-owner"><NavIcon name="user" :size="10" />{{ c._besitzer }}</span>
              <span class="cl-date">{{ fmtD(c.created_at) }}</span>
            </div>

          </div>
        </div>
      </div>

      <div v-if="cl.mehrVorhanden" style="display:flex;justify-content:center;padding:18px">
        <button class="btn btn-ghost btn-sm" @click="cl.mehrLaden()">Mehr laden</button>
      </div>
    </template>

    <!-- Ohne diesen Bereich wäre "Archivieren" ein Einwegknopf: die Liste
         verschwände aus der Übersicht und wäre nirgends mehr zu finden. -->
    <section v-if="cl.tab === 'mine'" class="archiv">
      <button v-if="!archivOffen" class="btn btn-ghost btn-sm" @click="archivOeffnen">
        <NavIcon name="archive" :size="14" />Archiv anzeigen
      </button>

      <template v-else>
        <div class="page-header" style="margin-top:8px">
          <div><h2 class="page-title" style="font-size:18px">Archiv</h2>
            <p class="page-sub">{{ cl.archiv.length }} archiviert</p></div>
          <button class="btn btn-ghost btn-sm" @click="archivOffen = false">Schliessen</button>
        </div>

        <div v-if="cl.laedtArchiv" style="display:flex;justify-content:center;padding:24px"><div class="spinner"></div></div>
        <div v-else-if="!cl.archiv.length" class="empty-state" style="padding:28px 0">
          <div class="empty-icon">🗂️</div>
          <div class="empty-title">Keine archivierten Checklisten</div>
        </div>
        <div v-else class="cl-grid">
          <div v-for="a in cl.archiv" :key="a.id" class="cl-card">
            <div class="cl-body">
              <div class="cl-title"><span v-if="a.icon" class="cl-sym">{{ a.icon }}</span>{{ a.title }}</div>
              <div class="cl-desc">{{ a.description || 'Keine Beschreibung' }}</div>
              <div class="cl-meta">
                <span class="cl-date">archiviert am {{ fmtD(a.deleted_at) }}</span>
              </div>
              <div class="cl-actions">
                <button @click="cl.stelleWiederHer(a.id)">Wiederherstellen</button>
                <button class="rot" @click="wirklichLoeschen(a)">Endgültig löschen</button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- Papierkorb: Gelöschtes bleibt hier, bis es von Hand entfernt
         wird. Ohne diesen Bereich wäre „Löschen“ ein Einwegknopf. -->
    <section v-if="cl.tab === 'mine'" class="archiv">
      <button v-if="!papierkorbOffen" class="btn btn-ghost btn-sm" @click="papierkorbOeffnen">
        <NavIcon name="trash" :size="14" />Papierkorb
      </button>

      <template v-else>
        <div class="page-header" style="margin-top:8px">
          <div><h2 class="page-title" style="font-size:18px">Papierkorb</h2>
            <p class="page-sub">
              <template v-if="cl.papierkorb.length">
                {{ cl.papierkorb.length }} gelöscht — hier liegen sie, bis du sie endgültig entfernst
              </template>
              <template v-else>leer</template>
            </p></div>
          <div class="kopf-tasten">
            <button v-if="cl.papierkorb.length" class="btn btn-ghost btn-sm rot" @click="papierkorbLeeren">
              Leeren
            </button>
            <button class="btn btn-ghost btn-sm" @click="papierkorbOffen = false">Schliessen</button>
          </div>
        </div>

        <div v-if="cl.laedtPapierkorb" style="display:flex;justify-content:center;padding:24px"><div class="spinner"></div></div>
        <div v-else-if="!cl.papierkorb.length" class="empty-state" style="padding:28px 0">
          <div class="empty-icon">🗑️</div>
          <div class="empty-title">Der Papierkorb ist leer</div>
          <div class="empty-sub">Gelöschte Checklisten landen hier und lassen sich zurückholen.</div>
        </div>
        <div v-else class="cl-grid">
          <div v-for="w in cl.papierkorb" :key="w.id" class="cl-card">
            <div class="cl-body">
              <div class="cl-title"><span v-if="w.icon" class="cl-sym">{{ w.icon }}</span>{{ w.title }}</div>
              <div class="cl-desc">{{ w.description || 'Keine Beschreibung' }}</div>
              <div class="cl-meta">
                <span class="cl-date">gelöscht am {{ fmtD(w.deleted_at) }}</span>
              </div>
              <div class="cl-actions">
                <button @click="zurueckholen(w)">Zurückholen</button>
                <button class="rot" @click="wirklichLoeschen(w)">Endgültig löschen</button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </section>

    <div v-if="importOffen" class="imp-overlay" @click.self="importOffen = false">
      <div class="imp-fenster">
        <ImportPanel @schliessen="importOffen = false"
                     @fertig="id => { importOffen = false; cl.oeffne(id); }" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.badge{font-size:11px;font-weight:600;color:var(--accent);background:rgba(var(--accent-schatten),.1);padding:2px 7px;border-radius:99px}
.badge-owner{display:inline-flex;align-items:center;gap:3px;font-size:11px;color:var(--muted)}
.imp-overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:60;
  display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto}
.imp-fenster{background:var(--surface);border-radius:var(--r);width:100%;max-width:560px;
  box-shadow:0 20px 60px rgba(0,0,0,.25)}
@media(max-width:640px){.imp-overlay{padding:0}.imp-fenster{max-width:none;min-height:100%;border-radius:0}}
.cl-sym{margin-right:7px}
.archiv{margin-top:28px;padding-top:18px;border-top:1px solid var(--border)}
.cl-actions .rot,.btn.rot{color:var(--danger)}
.cl-actions .rot:hover,.btn.rot:hover{border-color:var(--danger);background:rgba(239,68,68,.06)}

/* ---- Kopfzeile ---------------------------------------------------
   Titel und Zähler bleiben beieinander; die Knöpfe stehen rechts und
   rutschen am Handy in eine eigene Reihe, damit der Titel nicht
   zwischen ihnen zerquetscht wird. */
.kopf{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}
.kopf-text{min-width:0}
.kopf-tasten{display:flex;gap:8px;flex-shrink:0}

/* ---- Suchfeld ----------------------------------------------------
   Vorher stand hier ein unformatiertes <input type="search">: grauer
   Kasten mit abgeschrägtem Rand, Systemschrift, ohne Innenabstand. */
.suchzeile{display:flex;align-items:center;gap:9px;margin:14px 0 0;padding:0 13px;
  background:var(--surface);border:1px solid var(--border);border-radius:11px;
  transition:border-color .15s,box-shadow .15s}
.suchzeile:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px rgba(var(--accent-schatten),.13)}
.suchzeile > svg{color:var(--muted);flex-shrink:0}
.suchzeile input{flex:1;min-width:0;border:none;outline:none;background:none;font:inherit;font-size:14.5px;
  color:var(--text);padding:11px 0}
.suchzeile input::placeholder{color:var(--muted)}
/* Das eingebaute Kreuz von type="search" sieht in jedem Browser anders
   aus; hier steht ein eigenes, das zum Rest passt. */
.suchzeile input::-webkit-search-cancel-button{display:none}
.such-weg{background:none;border:none;color:var(--muted);font-size:20px;line-height:1;cursor:pointer;
  padding:4px 2px;border-radius:6px;flex-shrink:0}
.such-weg:hover{color:var(--text)}

/* ---- Karten-Menü -------------------------------------------------
   Statt vier Knöpfen auf jeder Karte. Löschen steht hinter einem
   Trennstrich und ist das einzige rote Element. */
.cl-card{position:relative}
/* Nachfolgende Karten werden später gezeichnet und lägen sonst über
   dem geöffneten Menü. Die Karte mit offenem Menü kommt nach vorn. */
.cl-card.menu-auf{z-index:20}
.karten-menu{position:absolute;top:10px;right:10px;z-index:2}
.menu-knopf{display:flex;align-items:center;justify-content:center;width:32px;height:32px;
  border:1px solid transparent;border-radius:9px;background:none;color:var(--muted);cursor:pointer;
  transition:background .15s,color .15s,border-color .15s}
.menu-knopf:hover,.menu-knopf.auf{background:var(--bg);color:var(--text);border-color:var(--border)}
.menu-liste{position:absolute;top:36px;right:0;min-width:208px;background:var(--surface);
  border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow-lg);padding:5px;
  display:flex;flex-direction:column;gap:1px}
.menu-liste button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 11px;border:none;
  background:none;border-radius:8px;font:inherit;font-size:13.5px;color:var(--text);text-align:left;
  cursor:pointer;transition:background .12s}
.menu-liste button:hover{background:var(--bg)}
.menu-liste button svg{color:var(--muted);flex-shrink:0}
.menu-liste .gefahr{color:var(--danger)}
.menu-liste .gefahr svg{color:var(--danger)}
.menu-liste .gefahr:hover{background:rgba(239,68,68,.08)}
.menu-strich{height:1px;background:var(--border);margin:4px 6px}

/* Der Titel darf nicht unter den Menüknopf laufen. */
.cl-card .cl-title{padding-right:34px}

@media(max-width:768px){
  .kopf{flex-direction:column;gap:12px}
  .kopf-tasten{width:100%}
  .kopf-tasten .btn{flex:1;justify-content:center}
  .suchzeile{margin:12px 0 0}
  .menu-liste{right:0;min-width:210px}
}
</style>
