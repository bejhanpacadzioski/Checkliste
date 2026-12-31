<script setup>
import {computed, ref} from "vue";
import {useAuth} from "../stores/auth.js";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {pct} from "../lib/format.js";
import ProgressRing from "../components/ProgressRing.vue";
import NavIcon from "../components/NavIcon.vue";
import Onboarding from "../components/Onboarding.vue";

const auth = useAuth();
const cl = useChecklists();
const ui = useUi();
const emit = defineEmits(["oeffne", "oeffneListe", "neu"]);

/* Beim ersten Start steht statt eines leeren Dashboards eine Auswahl
   fertiger Listen. Gezeigt wird es nur, solange im Profil kein
   Abschluss vermerkt ist — nicht nur in diesem Browser. */
const zeigtOnboarding = computed(() =>
  auth.profile && !auth.profile.onboarded_at && !cl.startListe.length && !cl.laedt);

async function ausStarter(s) {
  ui.zeigeLader("Erstelle…");
  const id = await cl.erstelleAusText({titel: s[0], icon: s[1], beschreibung: s[2], text: s[3]});
  await auth.onboardingFertig();
  ui.schliesseLader();
  if (id) emit("oeffneListe", id);
  else ui.zeigeToast("Checkliste konnte nicht erstellt werden");
}

async function leereListe() {
  await auth.onboardingFertig();
  emit("neu");
}

const vorname = computed(() => {
  const n = (auth.anzeigename || "").trim();
  return n.includes("@") ? "" : n.split(" ")[0] || "";
});
const gruss = computed(() => {
  const h = new Date().getHours();
  return h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend";
});

const summe = computed(() => {
  let erledigt = 0, gesamt = 0;
  Object.values(cl.startFortschritt).forEach(f => { erledigt += f.erledigt; gesamt += f.gesamt; });
  return {erledigt, gesamt, offen: gesamt - erledigt, prozent: pct(erledigt, gesamt)};
});

const titelVon = computed(() =>
  Object.fromEntries(cl.startListe.map(c => [c.id, {titel: c.title, icon: c.icon}])));

/* Reihum je ein Eintrag aus jeder Liste.

   Ohne das würde eine einzige lange Liste die ganze Startseite
   belegen und die übrigen blieben unsichtbar — gerade dann, wenn man
   den Überblick am nötigsten braucht. So steht oben der nächste
   Eintrag jeder Liste, dann der zweite jeder Liste, und so fort. */
const reihum = computed(() => {
  const nachListe = new Map();
  for (const e of cl.startNaechste) {
    if (!nachListe.has(e._cl)) nachListe.set(e._cl, []);
    nachListe.get(e._cl).push(e);
  }
  const raus = [];
  const spalten = [...nachListe.values()];
  const tiefste = Math.max(0, ...spalten.map(a => a.length));
  for (let r = 0; r < tiefste; r++) {
    for (const spalte of spalten) if (spalte[r]) raus.push(spalte[r]);
  }
  return raus;
});

/* Die Startseite zeigt nicht alle offenen Einträge, sondern die
   nächsten. Mehr als eine Handvoll ist keine Übersicht mehr, sondern
   eine zweite Checkliste. Auch aufgeklappt bleibt eine Grenze: bei
   hunderten Einträgen wäre die Seite weder schnell noch nützlich. */
const KURZ = 6, AUFGEKLAPPT = 30;
const alleZeigen = ref(false);
const naechste = computed(() =>
  reihum.value.slice(0, alleZeigen.value ? AUFGEKLAPPT : KURZ));
const restliche = computed(() => Math.max(0, reihum.value.length - AUFGEKLAPPT));

/* Listen nach Dringlichkeit: angefangene zuerst, davon die am
   weitesten fortgeschrittenen oben — die sind am ehesten fertig zu
   machen. Fertige und leere Listen stehen hinten. */
const listen = computed(() => cl.startListe
  .map(c => ({...c, f: cl.startFortschritt[c.id] || {erledigt: 0, gesamt: 0}}))
  .map(c => ({...c, p: pct(c.f.erledigt, c.f.gesamt), angefangen: c.f.gesamt > 0 && c.f.erledigt < c.f.gesamt}))
  .sort((a, b) => (b.angefangen - a.angefangen) || (b.p - a.p))
  .slice(0, 6));

const laeuft = ref(new Set());

async function abhaken(e) {
  if (laeuft.value.has(e.id)) return;
  laeuft.value = new Set(laeuft.value).add(e.id);
  const ok = await cl.hakeAbVonStart(e);
  const s = new Set(laeuft.value); s.delete(e.id); laeuft.value = s;
  if (ok) ui.zeigeToast("„" + e.title + "“ erledigt");
}
</script>

<template>
  <Onboarding v-if="zeigtOnboarding"
              @starter="ausStarter"
              @leer="leereListe"
              @ueberspringen="auth.onboardingFertig()" />

  <div v-else class="home">
    <header class="hd">
      <div class="hd-text">
        <h1 class="page-title">{{ gruss }}{{ vorname ? ', ' + vorname : '' }}</h1>
        <p class="hd-sub" v-if="summe.gesamt">
          Noch <strong>{{ summe.offen }}</strong>
          {{ summe.offen === 1 ? 'Eintrag' : 'Einträge' }} offen
          <span class="hd-dim">· {{ summe.erledigt }} von {{ summe.gesamt }} erledigt</span>
        </p>
        <p class="hd-sub" v-else>Noch keine Einträge angelegt.</p>
      </div>
      <div class="balken" v-if="summe.gesamt" :title="summe.prozent + '% erledigt'">
        <div class="balken-fuell" :style="{width: summe.prozent + '%'}"></div>
      </div>
      <button class="btn btn-primary hd-neu" @click="emit('neu')">
        <NavIcon name="plus" :size="16" /> Neue Checkliste
      </button>
    </header>

    <!-- Das Herzstück: hier wird abgehakt, ohne eine Liste zu öffnen. -->
    <section class="abschnitt">
      <h2 class="ab-titel">
        Als Nächstes
        <span class="ab-zahl" v-if="cl.startNaechste.length">{{ cl.startNaechste.length }}</span>
      </h2>

      <div v-if="cl.laedt && !cl.startNaechste.length" class="platzhalter">
        <div v-for="i in 3" :key="i" class="skel"></div>
      </div>

      <div v-else-if="!cl.startNaechste.length" class="leer">
        <div class="leer-icon">🎉</div>
        <div class="leer-titel">{{ summe.gesamt ? 'Alles erledigt' : 'Noch nichts zu tun' }}</div>
        <div class="leer-sub">
          {{ summe.gesamt ? 'Kein offener Eintrag in deinen Listen.' : 'Lege eine Checkliste an, dann erscheint sie hier.' }}
        </div>
        <button class="btn btn-primary" @click="emit('neu')">Neue Checkliste</button>
      </div>

      <template v-else>
        <ul class="eintraege">
          <li v-for="e in naechste" :key="e.id" class="eintrag">
            <button class="haken" :class="{laeuft: laeuft.has(e.id)}"
                    :aria-label="'„' + e.title + '“ abhaken'"
                    :disabled="laeuft.has(e.id)" @click="abhaken(e)"></button>
            <button class="eintrag-text" @click="cl.oeffne(e._cl)">
              <span class="e-titel">{{ e.title }}</span>
              <span class="e-liste">
                <span v-if="titelVon[e._cl]?.icon" class="e-icon">{{ titelVon[e._cl].icon }}</span>
                {{ titelVon[e._cl]?.titel || 'Checkliste' }}
              </span>
            </button>
          </li>
        </ul>
        <button v-if="reihum.length > KURZ" class="mehr" @click="alleZeigen = !alleZeigen">
          {{ alleZeigen ? 'Weniger zeigen' : 'Alle ' + reihum.length + ' offenen Einträge' }}
        </button>
        <p v-if="alleZeigen && restliche" class="mehr-hinweis">
          Noch {{ restliche }} weitere — die findest du in den Listen selbst.
        </p>
      </template>
    </section>

    <section class="abschnitt" v-if="listen.length">
      <h2 class="ab-titel">
        Deine Listen
        <button class="ab-link" @click="emit('oeffne', 'Check')">Alle ansehen</button>
      </h2>
      <div class="kacheln">
        <button v-for="c in listen" :key="c.id" class="kachel" @click="cl.oeffne(c.id)">
          <ProgressRing :pct="c.p" />
          <span class="k-text">
            <span class="k-titel">
              <span v-if="c.icon" class="k-icon">{{ c.icon }}</span>{{ c.title }}
            </span>
            <span class="k-sub">
              <template v-if="c.f.gesamt">{{ c.f.erledigt }}/{{ c.f.gesamt }} erledigt</template>
              <template v-else>noch leer</template>
              <template v-if="c._besitzer"> · von {{ c._besitzer }}</template>
            </span>
          </span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Seitlicher Abstand kommt von #content; hier nur unten mehr Luft. */
.home{padding:0 0 18px;max-width:860px}

/* Zwei Spalten: Text links, Knopf rechts. Der Balken läuft über die
   ganze Breite darunter. Am Handy klappt alles untereinander, und der
   Balken steht vor dem Knopf — erst der Stand, dann die Handlung. */
.hd{display:grid;grid-template-columns:1fr auto;align-items:start;gap:10px 16px}
.hd-text{min-width:0}
.hd .balken{grid-column:1 / -1}
.hd-sub{font-size:14px;color:var(--muted);margin-top:2px}
.hd-sub strong{color:var(--text);font-weight:700}
.hd-dim{opacity:.72}
.hd-neu{flex-shrink:0;display:inline-flex;align-items:center;gap:7px}

.balken{height:6px;border-radius:99px;background:var(--border);overflow:hidden;margin:6px 0 0}
.balken-fuell{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--accent),var(--accent2));
  transition:width .35s ease}

.abschnitt{margin-top:28px}
.ab-titel{display:flex;align-items:center;gap:9px;font-size:12.5px;font-weight:700;text-transform:uppercase;
  letter-spacing:.7px;color:var(--muted);margin-bottom:11px}
.ab-zahl{background:var(--accent);color:#fff;border-radius:99px;min-width:20px;height:20px;padding:0 6px;
  display:inline-flex;align-items:center;justify-content:center;font-size:11px;letter-spacing:0}
.ab-link{margin-left:auto;background:none;border:none;color:var(--accent);font:inherit;font-size:12px;
  font-weight:700;text-transform:none;letter-spacing:0;cursor:pointer;padding:2px 4px;border-radius:6px}
.ab-link:hover{text-decoration:underline}

.eintraege{list-style:none;display:flex;flex-direction:column;gap:7px;margin:0;padding:0}
.eintrag{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--border);
  border-radius:13px;padding:11px 14px;transition:border-color .15s,box-shadow .15s}
.eintrag:hover{border-color:var(--accent);box-shadow:var(--shadow)}

/* Grosse Trefferfläche: 26px sichtbar, aber mit Innenabstand gut
   zu treffen — am Handy wird hier mit dem Daumen gearbeitet. */
.haken{width:26px;height:26px;flex-shrink:0;border:2px solid var(--border);border-radius:8px;
  background:var(--bg);cursor:pointer;position:relative;transition:border-color .15s,background .15s}
.haken:hover:not(:disabled){border-color:var(--accent)}
.haken.laeuft{border-color:var(--accent);background:var(--accent);opacity:.55}
.haken.laeuft::after{content:"";position:absolute;inset:5px;border:2px solid #fff;border-top-color:transparent;
  border-radius:50%;animation:dreh .6s linear infinite}
@keyframes dreh{to{transform:rotate(360deg)}}

.eintrag-text{flex:1;min-width:0;background:none;border:none;padding:0;text-align:left;cursor:pointer;
  font-family:inherit;color:var(--text)}
.e-titel{display:block;font-size:14.5px;font-weight:600;line-height:1.35;word-break:break-word}
.e-liste{display:block;font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis}
.e-icon{margin-right:4px}

.mehr{margin-top:10px;background:none;border:1px dashed var(--border);border-radius:11px;width:100%;
  padding:9px;color:var(--muted);font:inherit;font-size:13px;font-weight:600;cursor:pointer;
  transition:border-color .15s,color .15s}
.mehr:hover{border-color:var(--accent);color:var(--accent)}
.mehr-hinweis{font-size:11.5px;color:var(--muted);margin-top:7px;text-align:center}

.kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:10px}
.kachel{display:flex;align-items:center;gap:13px;background:var(--surface);border:1px solid var(--border);
  border-radius:13px;padding:13px 15px;cursor:pointer;font-family:inherit;text-align:left;color:var(--text);
  transition:border-color .15s,box-shadow .15s,transform .15s}
.kachel:hover{border-color:var(--accent);box-shadow:var(--shadow);transform:translateY(-1px)}
.k-text{min-width:0;flex:1}
.k-titel{display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.k-icon{margin-right:5px}
.k-sub{display:block;font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis}

.leer{text-align:center;padding:30px 20px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--r)}
.leer-icon{font-size:34px;line-height:1}
.leer-titel{font-size:16px;font-weight:700;margin:9px 0 3px}
.leer-sub{font-size:13.5px;color:var(--muted);margin-bottom:15px}

.platzhalter{display:flex;flex-direction:column;gap:7px}
.skel{height:50px;border-radius:13px;background:linear-gradient(90deg,var(--surface),var(--border),var(--surface));
  background-size:200% 100%;animation:schimmer 1.3s ease-in-out infinite}
@keyframes schimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}

@media(max-width:768px){
  .home{padding:0 0 18px}
  .hd{grid-template-columns:1fr;gap:12px}
  .hd .balken{order:1;margin:0}
  .hd-neu{order:2;width:100%;justify-content:center}
  .kacheln{grid-template-columns:1fr}
}
</style>
