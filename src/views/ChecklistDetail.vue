<script setup>
import {ref, computed} from "vue";
import {starteZiehen} from "../lib/dragSort.js";
import IconPicker from "../components/IconPicker.vue";
import {useChecklists} from "../stores/checklists.js";
import {useUi} from "../stores/ui.js";
import {useSharing} from "../stores/sharing.js";
import {printWithFilename, buildCheckboxPdf, downloadBytes} from "../lib/pdf.js";
import {pdfFileName, pct} from "../lib/format.js";
import NavIcon from "../components/NavIcon.vue";
import InlineEdit from "../components/InlineEdit.vue";
import ProgressRing from "../components/ProgressRing.vue";

const cl = useChecklists();
const ui = useUi();
const sharing = useSharing();

const neuerEintrag = ref({});     // katId|"" -> Text
const zieht = ref(null);          // {katId, index} während des Ziehens
const symbolOffen = ref(false);

/* Beim Ziehen: Griff festhalten, Ziel aus der Zeigerposition bestimmen
   und erst beim Loslassen speichern. */
function ziehenEintrag(ev, katId, index, blockId) {
  zieht.value = {katId: blockId, index};
  starteZiehen({
    ev, index,
    zeilen: () => [...document.querySelectorAll(`[data-liste="${blockId}"] .item-row`)],
    aufVorschau: () => {},
    aufAbschluss: async (von, nach) => {
      zieht.value = null;
      if (von !== nach) await cl.verschiebeEintrag(katId, von, nach);
    }
  });
}

function ziehenKategorie(ev, index) {
  starteZiehen({
    ev, index,
    zeilen: () => [...document.querySelectorAll("#detailBody .cat-block")],
    aufAbschluss: async (von, nach) => {
      // Der Block "Ohne Kategorie" steht immer vorn und zaehlt nicht mit
      const versatz = 1;
      if (von !== nach) await cl.verschiebeKategorie(von - versatz, nach - versatz);
    }
  });
}
const prozent = computed(() => pct(cl.detailErledigt, cl.detailGesamt));

/* Der Block "Ohne Kategorie" erschien früher nur, wenn dort schon etwas
   stand. Damit gab es keinen Weg, den ersten solchen Eintrag anzulegen:
   das Eingabefeld lag ausschliesslich in den Kategorien. Der Block ist
   deshalb immer da; seine Überschrift zeigt er nur, wenn es überhaupt
   Kategorien gibt, von denen er sich abheben müsste. */
function bloecke() {
  const b = [{
    id: "", titel: "Ohne Kategorie", eintraege: cl.ohneKategorie, kat: null,
    zeigTitel: cl.kategorien.length > 0
  }];
  cl.kategorien.forEach(k => b.push({
    id: k.id, titel: k.title, eintraege: cl.eintraegeNachKat[k.id] || [], kat: k, zeigTitel: true
  }));
  return b;
}

async function eintragHinzu(katId) {
  const t = (neuerEintrag.value[katId] || "").trim();
  if (!t) return;
  neuerEintrag.value[katId] = "";
  await cl.fuegeEintragHinzu(katId || null, t);
}

async function kategorieHinzu() {
  const t = await ui.frageText({titel: "Neue Kategorie", input: {label: "Name", placeholder: "z.B. Kleidung"}});
  if (t) await cl.fuegeKategorieHinzu(t);
}

async function kategorieLoeschen(kat) {
  const anzahl = (cl.eintraegeNachKat[kat.id] || []).length;
  const ok = await ui.frage({
    titel: "Kategorie löschen?",
    sub: anzahl
      ? "„" + kat.title + "“ und " + anzahl + (anzahl === 1 ? " Eintrag" : " Einträge") + " werden gelöscht."
      : "„" + kat.title + "“ wird gelöscht.",
    confirmLabel: "Löschen", danger: true
  });
  if (ok) await cl.loescheKategorie(kat);
}

/* Ein Knopf, dann die Frage: zwei Knöpfe nebeneinander mussten den
   Unterschied in ein Wort pressen, was sich schief las. */
async function pdfExport() {
  const art = await ui.frageWahl({
    titel: "PDF Export",
    sub: "Soll sich die Liste im PDF anhaken lassen?",
    options: [
      {value: "form", label: "Ja, mit anklickbaren Kästchen",
       desc: "Die Kästchen lassen sich im PDF selbst anhaken, etwa unterwegs auf dem Handy."},
      {value: "print", label: "Nein, nur zum Ansehen und Drucken",
       desc: "Die kompakte Übersicht über die Druckfunktion."}
    ]
  });
  if (art === "print") { printWithFilename(cl.offen.title); return; }
  if (art !== "form") return;

  ui.zeigeLader("Bereite PDF vor…");
  try {
    const bytes = await buildCheckboxPdf(cl.pdfDaten());
    downloadBytes(bytes, pdfFileName(cl.offen.title) + ".pdf");
    ui.zeigeToast("PDF zum Abhaken erstellt");
  } catch {
    ui.zeigeToast("PDF konnte nicht erstellt werden");
  } finally { ui.schliesseLader(); }
}
</script>

<template>
  <div id="detailOverlay" :class="{open: !!cl.offen}" @click.self="cl.schliesse()">
    <div id="detailPanel" v-if="cl.offen">
      <header class="detail-head">
        <button class="icon-btn" aria-label="Schliessen" @click="cl.schliesse()"><NavIcon name="close" :size="20" /></button>
        <!-- Ohne Symbol stand hier ein ＋ in einem Kasten, direkt neben dem
             Schliessen-Kreuz. Das liest sich als „etwas hinzufügen“ — der
             erste Blick darauf war eine Rückfrage, was der Knopf tut. Der
             leere Zustand zeigt jetzt einen Smiley-Umriss und keinen Rahmen. -->
        <button v-if="cl.darfBearbeiten" class="sym-btn" :class="{leer: !cl.offen.icon}"
                :title="cl.offen.icon ? 'Symbol ändern' : 'Symbol wählen'"
                :aria-label="cl.offen.icon ? 'Symbol ändern' : 'Symbol wählen'"
                @click="symbolOffen = true">
          <template v-if="cl.offen.icon">{{ cl.offen.icon }}</template>
          <NavIcon v-else name="smiley" :size="20" />
        </button>
        <InlineEdit v-if="cl.darfBearbeiten" class="detail-title" :model-value="cl.offen.title"
                    @speichern="t => cl.benenneCheckliste(t)" />
        <span v-else class="detail-title">{{ cl.offen.title }}</span>
        <div class="detail-actions">
          <button v-if="cl.darfVerwalten" class="btn btn-ghost btn-sm" title="Teilen"
                  @click="sharing.oeffne(cl.offen.id)">
            <NavIcon name="share" :size="14" /><span class="btn-label">Teilen</span>
          </button>
          <button class="btn btn-ghost btn-sm" title="Als PDF exportieren" @click="pdfExport">
            <NavIcon name="pdf" :size="14" /><span class="btn-label">PDF Export</span>
          </button>
        </div>
      </header>

      <div class="detail-progress">
        <ProgressRing :pct="prozent" />
        <span>{{ cl.detailErledigt }} von {{ cl.detailGesamt }} erledigt</span>
      </div>

      <p v-if="!cl.darfBearbeiten" class="nur-lesen">
        <NavIcon name="user" :size="14" />
        Du darfst diese Checkliste ansehen, aber nicht ändern.
      </p>

      <div id="detailBody">
        <div v-if="cl.laedtDetail" style="display:flex;justify-content:center;padding:48px"><div class="spinner"></div></div>

        <template v-else>
          <section v-for="(b, bi) in bloecke()" :key="b.id || 'ohne'" class="cat-block">
            <div v-if="b.zeigTitel" class="cat-header">
              <button v-if="b.kat && cl.darfBearbeiten" class="griff" aria-label="Kategorie verschieben"
                      @pointerdown="ev => ziehenKategorie(ev, bi)">⠿</button>
              <InlineEdit v-if="b.kat && cl.darfBearbeiten" class="cat-title" :model-value="b.titel"
                          @speichern="t => cl.benenneKategorie(b.kat, t)" />
              <span v-else class="cat-title">{{ b.titel }}</span>
              <button v-if="b.kat && cl.darfBearbeiten" class="cat-del-btn" aria-label="Kategorie löschen" @click="kategorieLoeschen(b.kat)">
                <NavIcon name="trash" :size="14" />
              </button>
            </div>

            <div :data-liste="b.id || 'ohne'">
            <div v-for="(it, ii) in b.eintraege" :key="it.id" class="item-row"
                 :class="{zieht: zieht && zieht.katId === (b.id || 'ohne') && zieht.index === ii}">
              <button v-if="cl.darfBearbeiten" class="griff" aria-label="Eintrag verschieben"
                      @pointerdown="ev => ziehenEintrag(ev, b.kat ? b.kat.id : null, ii, b.id || 'ohne')">⠿</button>
              <input type="checkbox" :checked="it.is_checked" :disabled="!cl.darfBearbeiten"
                     @change="cl.schalteEintrag(it)">
              <InlineEdit v-if="cl.darfBearbeiten" class="item-label" :class="{done: it.is_checked}"
                          :model-value="it.title" @speichern="t => cl.benenneEintrag(it, t)" />
              <span v-else class="item-label" :class="{done: it.is_checked}">{{ it.title }}</span>
              <button v-if="cl.darfBearbeiten" class="item-del" aria-label="Eintrag löschen" @click="cl.loescheEintrag(it, b.kat ? b.kat.id : null)">
                <NavIcon name="trash" :size="13" />
              </button>
            </div>
            </div>

            <form v-if="cl.darfBearbeiten" class="item-add" @submit.prevent="eintragHinzu(b.id)">
              <input v-model="neuerEintrag[b.id]" type="text"
                     :placeholder="b.kat || !b.zeigTitel ? 'Eintrag hinzufügen…' : 'Eintrag ohne Kategorie…'">
              <button type="submit" class="btn btn-ghost btn-sm"><NavIcon name="plus" :size="13" /></button>
            </form>
          </section>

          <button v-if="cl.darfBearbeiten" class="btn btn-ghost btn-sm" style="margin-top:14px"
                  @click="kategorieHinzu">
            <NavIcon name="plus" :size="13" />Kategorie hinzufügen
          </button>
        </template>
      </div>
    </div>
    <div v-if="symbolOffen" class="sym-overlay" @click.self="symbolOffen = false">
      <div class="sym-fenster">
        <IconPicker :aktuell="cl.offen?.icon || ''"
                    @schliessen="symbolOffen = false"
                    @waehlen="z => { cl.setzeIcon(cl.offen.id, z); symbolOffen = false; }" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-head{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid var(--border);flex-wrap:wrap}
.detail-title{font-size:19px;font-weight:700;flex:1;min-width:140px;border:none;background:none;color:var(--text);font-family:inherit}
.detail-actions{display:flex;gap:6px}
.detail-progress{display:flex;align-items:center;gap:12px;padding:14px 20px;border-bottom:1px solid var(--border);font-size:13px;color:var(--muted)}
/* Der scrollende Bereich des Detailfensters.

   min-height:0 ist hier entscheidend und nicht wegzulassen: ein
   Flex-Element bekommt von sich aus min-height:auto und schrumpft
   deshalb nie unter die Höhe seines Inhalts. Ohne diese Zeile wächst
   der Bereich über das Fenster hinaus, overflow-y greift nie, und die
   Liste lässt sich nicht scrollen — sie ist unten einfach abgeschnitten.

   overscroll-behavior verhindert, dass das Wischen am Ende der Liste
   auf die Seite dahinter durchschlägt. */
#detailBody{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;
  overscroll-behavior:contain;padding:18px 20px 90px}
.cat-block{margin-bottom:22px}
.cat-header{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.cat-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--accent);flex:1;
  border:none;background:none;font-family:inherit}
.item-row{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border)}
.item-label{flex:1;font-size:14.5px;border:none;background:none;color:var(--text);font-family:inherit}
.item-label.done{text-decoration:line-through;color:var(--muted)}
.item-del{background:none;border:none;color:var(--muted);cursor:pointer;opacity:0;transition:opacity .15s;padding:4px}
.item-row:hover .item-del{opacity:1}
.item-add{display:flex;gap:6px;margin-top:10px}
.nur-lesen{display:flex;align-items:center;gap:8px;margin:0;padding:10px 20px;font-size:13px;
  color:var(--muted);background:var(--bg);border-bottom:1px solid var(--border)}
.item-row input[type=checkbox]:disabled{cursor:default;opacity:.55}
.sym-btn{background:none;border:1px solid var(--border);border-radius:10px;width:34px;height:34px;
  font-size:18px;line-height:1;cursor:pointer;color:var(--muted);flex-shrink:0;
  display:flex;align-items:center;justify-content:center;padding:0}
.sym-btn:hover{border-color:var(--accent)}
/* Leer heisst: kein Kasten und nichts, was nach Aktionsknopf aussieht. */
.sym-btn.leer{border-color:transparent;opacity:.45}
.sym-btn.leer:hover{border-color:transparent;opacity:1;color:var(--accent)}
/* Lag auf 70 und damit unter der Detailansicht (100/101) — die Auswahl
   erschien hinter der offenen Checkliste. 150 ist die Ebene der
   Dialoge, auf der auch das Teilen-Fenster liegt. */
.sym-overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:150;
  display:flex;align-items:center;justify-content:center;padding:24px}
.sym-fenster{background:var(--surface);border-radius:var(--r);width:100%;max-width:420px;
  box-shadow:0 20px 60px rgba(0,0,0,.25)}
.griff{background:none;border:none;color:var(--muted);cursor:grab;font-size:15px;line-height:1;
  padding:2px 4px;touch-action:none;opacity:.45;font-family:inherit}
.griff:hover{opacity:1}
.griff:active{cursor:grabbing}
.item-row.zieht{opacity:.5;background:rgba(var(--accent-schatten),.06)}
.item-add input{flex:1;padding:8px 11px;border:1px solid var(--border);border-radius:9px;background:var(--bg);
  color:var(--text);font-size:14px;font-family:inherit;outline:none}
/* Ohne Hover (Touch) bliebe das Löschsymbol unsichtbar. */
@media(hover:none){.item-del{opacity:.7}}
</style>
