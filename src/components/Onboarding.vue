<script setup>
import {computed} from "vue";
import {useAuth} from "../stores/auth.js";

const auth = useAuth();
const emit = defineEmits(["starter", "leer", "ueberspringen"]);

/* Vier Startlisten, damit der erste Bildschirm nicht leer ist. Der
   Text nach dem Namen wird eingerückt gelesen: Zeilen ohne Strich sind
   Kategorien, Zeilen mit Strich die Einträge darunter. */
const STARTER = [
  ["Camping", "🏕️", "Packliste fürs Camping",
   "Schlafen\n- Zelt\n- Schlafsack\n- Isomatte\n\nKochen\n- Gaskocher\n- Geschirr\n- Besteck"],
  ["Wandern", "🎒", "Für Tagestouren",
   "Ausrüstung\n- Wanderschuhe\n- Rucksack\n- Regenjacke\n\nVerpflegung\n- Wasser\n- Snacks"],
  ["Flugreise", "✈️", "Nichts vergessen am Flughafen",
   "Dokumente\n- Pass/ID\n- Boardingpass\n- Versicherung\n\nHandgepäck\n- Kopfhörer\n- Ladegerät"],
  ["Einkauf", "🛒", "Der Wocheneinkauf",
   "Lebensmittel\n- Brot\n- Milch\n- Früchte\n\nHaushalt\n- Küchenpapier\n- Müllsäcke"]
];

/* computed, nicht einfach eine Funktion: im Template wird der Wert
   gelesen und auch auf leer geprüft — eine Funktion wäre dort immer
   wahr und würde ihren eigenen Quelltext ausgeben. */
const vorname = computed(() => {
  const n = (auth.anzeigename || "").trim();
  // Eine E-Mail-Adresse ist kein Vorname: dann lieber gar keine Anrede.
  return n.includes("@") ? "" : n.split(" ")[0];
});

/* Diese Komponente stellt nur dar und löst aus. Angelegt wird die
   Checkliste in der Ansicht darüber: sobald die erste Liste existiert,
   verschwindet das Onboarding — eine Meldung von hier käme dann nicht
   mehr an, weil die Komponente bereits abgebaut ist. */
</script>

<template>
  <div class="ob">
    <div class="ob-hero">
      <h2>Willkommen{{ vorname ? ', ' + vorname : '' }}!</h2>
      <p>Starte mit einer fertigen Liste — du kannst alles umbenennen, ergänzen
         und später per E-Mail mit anderen teilen.</p>
    </div>

    <div class="ob-grid">
      <button v-for="s in STARTER" :key="s[0]" class="ob-card" @click="emit('starter', s)">
        <span class="ob-icon">{{ s[1] }}</span>
        <span class="ob-name">{{ s[0] }}</span>
        <span class="ob-sub">{{ s[2] }}</span>
      </button>
      <button class="ob-card" @click="emit('leer')">
        <span class="ob-icon">➕</span>
        <span class="ob-name">Leere Checkliste</span>
        <span class="ob-sub">Ganz von vorn anfangen</span>
      </button>
    </div>

    <button class="btn btn-ghost btn-sm" @click="emit('ueberspringen')">Überspringen</button>
  </div>
</template>

<style scoped>
.ob{padding:28px 24px 40px;max-width:900px;margin:0 auto}
.ob-hero h2{font-size:26px;font-weight:700;margin:0 0 6px}
.ob-hero p{color:var(--muted);font-size:14px;margin:0 0 24px;max-width:46ch;line-height:1.55}
.ob-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));margin-bottom:18px}
.ob-card{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;
  background:var(--surface);border:1px solid var(--border);border-radius:var(--r);cursor:pointer;
  text-align:left;transition:border-color .15s,transform .15s}
.ob-card:hover{border-color:var(--accent);transform:translateY(-2px)}
.ob-icon{font-size:26px}
.ob-name{font-weight:650;font-size:15px}
.ob-sub{font-size:12px;color:var(--muted)}
</style>
