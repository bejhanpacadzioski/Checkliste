import {defineStore} from "pinia";
import {rateSymbol, rateSymbolAusInhalt} from "../lib/icons.js";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "./auth.js";
import {useUi} from "./ui.js";

export const SEITENGROESSE = 24;

/* Eine Checkliste besteht aus Kategorien, die Einträge enthalten, und
   zusätzlich Einträgen ohne Kategorie. Die Fortschrittsanzeige zählt
   beides zusammen.

   Der Store hält bewusst nur Daten und Datenbankzugriffe. Was der Nutzer
   davon sieht, entscheiden die Komponenten — das war in der früheren
   Fassung vermischt und der Hauptgrund, warum eine Änderung an der
   Anzeige immer auch die Logik berührte. */
export const useChecklists = defineStore("checklists", {
  state: () => ({
    tab: "mine",            // mine | shared
    suche: "",
    limit: SEITENGROESSE,
    gesamt: 0,
    liste: [],
    fortschritt: {},        // id -> {erledigt, gesamt}, zum gerade gewählten Reiter
    naechste: [],           // offene Einträge quer über alle Listen

    /* Die Startseite hat einen eigenen Satz Zahlen.

       Vorher rechnete sie mit `liste` und `fortschritt`, und darin
       steht, je nach Reiter, mal die eigene, mal die geteilte Liste.
       Wer einmal auf „Geteilt mit mir“ war, sah auf der Startseite
       fremde Einträge und fremde Kacheln. Dasselbe geschah beim
       Suchen und beim Nachladen: die Startseite zeigte dann nur noch
       die Treffer. Sie wird jetzt ausschliesslich aus den eigenen,
       ungefilterten Listen gefüllt. */
    startListe: [],
    startFortschritt: {},
    startNaechste: [],
    laedtListe: false,

    offen: null,            // geöffnete Checkliste (Detail)
    /* Eigenes Recht auf der geöffneten Liste: owner | full | edit | read.
       Ohne das zeigte die App jedem alles an — die Datenbank wies die
       Schreibversuche still ab, und die Änderung war beim nächsten
       Laden wieder weg. */
    offenRecht: "owner",
    kategorien: [],
    eintraegeNachKat: {},
    ohneKategorie: [],
    laedtDetail: false,
    archiv: [],
    laedtArchiv: false,
    papierkorb: [],
    laedtPapierkorb: false,
    _laufend: null
  }),
  getters: {
    mehrVorhanden: s => s.tab === "mine" && s.liste.length < s.gesamt,
    detailGesamt: s => s.ohneKategorie.length +
      Object.values(s.eintraegeNachKat).reduce((n, a) => n + a.length, 0),
    detailErledigt: s => s.ohneKategorie.filter(i => i.is_checked).length +
      Object.values(s.eintraegeNachKat).reduce((n, a) => n + a.filter(i => i.is_checked).length, 0),

    /* Bearbeiten: Einträge und Kategorien ändern.
       Verwalten: zusätzlich teilen, archivieren, löschen. */
    darfBearbeiten: s => ["owner", "full", "edit"].includes(s.offenRecht),
    darfVerwalten:  s => ["owner", "full"].includes(s.offenRecht)
  },
  actions: {
    setzeTab(t) { this.tab = t; this.limit = SEITENGROESSE; return this.ladeListe(); },
    setzeSuche(q) { this.suche = q; this.limit = SEITENGROESSE; return this.ladeListe(); },
    mehrLaden() { this.limit += SEITENGROESSE; return this.ladeListe(); },

    /* Gegen Doppelaufrufe abgesichert: beim Start können Mount und der
       Wechsel auf "angemeldet" fast gleichzeitig laden wollen. Liefen
       beide, zählte _ladeFortschritt die Einträge doppelt, weil der
       zweite Lauf die Zählung zurücksetzte, während der erste noch
       hochzählte. Ein laufender Aufruf wird deshalb geteilt statt
       ein zweites Mal gestartet. */
    ladeListe() {
      if (this._laufend) return this._laufend;
      this._laufend = this._ladeListe().finally(() => { this._laufend = null; });
      return this._laufend;
    },
    async _ladeListe() {
      const auth = useAuth();
      if (!auth.user) return;
      this.laedtListe = true;
      try {
        this.tab === "shared" ? await this._ladeGeteilte(auth) : await this._ladeEigene(auth);
        const {fortschritt, naechste} = await this._ladeFortschritt(this.liste.map(c => c.id));
        this.fortschritt = fortschritt;
        this.naechste = naechste;
        /* Nur der ungefilterte Blick auf die eigenen Listen taugt für
           die Startseite — nicht der Reiter „Geteilt mit mir“, nicht
           ein Suchergebnis. */
        if (this.tab === "mine" && !this.suche) {
          this.startListe = this.liste;
          this.startFortschritt = fortschritt;
          this.startNaechste = naechste;
        }
      } finally { this.laedtListe = false; }
    },

    async _ladeEigene(auth) {
      let q = supabase.from("checklists").select("*")
        .eq("owner_id", auth.user.id).is("deleted_at", null).eq("archived", false);
      let c = supabase.from("checklists").select("*", {count: "exact", head: true})
        .eq("owner_id", auth.user.id).is("deleted_at", null).eq("archived", false);
      if (this.suche) {
        // % und _ sind in ilike Platzhalter und müssen maskiert werden,
        // sonst findet die Suche nach "50%" plötzlich alles.
        const muster = "%" + this.suche.replace(/[%_]/g, m => "\\" + m) + "%";
        q = q.ilike("title", muster); c = c.ilike("title", muster);
      }
      const [listRes, countRes] = await Promise.all([
        q.order("created_at", {ascending: false}).range(0, this.limit),
        c
      ]);
      this.liste = listRes.data || [];
      this.gesamt = countRes.count || 0;
    },

    async _ladeGeteilte(auth) {
      const {data: shares} = await supabase.from("checklist_shares")
        .select("checklist_id,permission").eq("shared_with", auth.user.id);
      if (!shares || !shares.length) { this.liste = []; this.gesamt = 0; return; }
      const ids = shares.map(s => s.checklist_id);
      const rechte = Object.fromEntries(shares.map(s => [s.checklist_id, s.permission]));
      const {data: cls} = await supabase.from("checklists").select("*").in("id", ids).is("deleted_at", null);
      const besitzerIds = [...new Set((cls || []).map(c => c.owner_id).filter(Boolean))];
      let namen = {};
      if (besitzerIds.length) {
        const {data: ps} = await supabase.from("profiles").select("id,display_name,email").in("id", besitzerIds);
        (ps || []).forEach(p => { namen[p.id] = p.display_name || p.email || ""; });
      }
      this.liste = (cls || []).map(cl => ({...cl, _recht: rechte[cl.id], _besitzer: namen[cl.owner_id] || ""}));
      this.gesamt = this.liste.length;
    },

    /* Fortschritt für die Kacheln: in zwei Abfragen statt einer pro Liste.

       Dieselben zwei Abfragen liefern auch die offenen Einträge für die
       Startseite. Sie werden hier gleich mitgenommen, statt sie später
       noch einmal zu holen — die Zeilen sind ohnehin schon da. */
    async _ladeFortschritt(ids) {
      const fortschritt = {};
      if (!ids.length) return {fortschritt, naechste: []};
      ids.forEach(id => { fortschritt[id] = {erledigt: 0, gesamt: 0}; });
      const {data: cats} = await supabase.from("checklist_categories")
        .select("id,checklist_id,sort_order").in("checklist_id", ids);
      const katZuCl = Object.fromEntries((cats || []).map(c => [c.id, c.checklist_id]));
      const katRang = Object.fromEntries((cats || []).map(c => [c.id, c.sort_order || 0]));
      const katIds = Object.keys(katZuCl);
      const [inKat, ohneKat] = await Promise.all([
        katIds.length
          ? supabase.from("checklist_items").select("id,title,is_checked,category_id,sort_order").in("category_id", katIds)
          : {data: []},
        supabase.from("checklist_items").select("id,title,is_checked,checklist_id,sort_order")
          .in("checklist_id", ids).is("category_id", null)
      ]);

      const offen = [];
      const nimm = (clId, it, rang) => {
        const f = fortschritt[clId];
        if (!f) return;
        f.gesamt++;
        if (it.is_checked) f.erledigt++;
        else offen.push({...it, _cl: clId, _rang: rang});
      };
      (inKat.data || []).forEach(it => nimm(katZuCl[it.category_id], it, katRang[it.category_id]));
      /* Einträge ohne Kategorie stehen in der Liste zuoberst, also auch hier. */
      (ohneKat.data || []).forEach(it => nimm(it.checklist_id, it, -1));

      /* Reihenfolge wie in der Liste selbst: erst nach Kategorie, dann
         nach Position innerhalb der Kategorie. */
      offen.sort((a, b) => (a._rang - b._rang) || ((a.sort_order || 0) - (b.sort_order || 0)));
      return {fortschritt, naechste: offen};
    },

    /* Eine Freigabe an sich selbst beenden.

       Die Datenbank lässt das über eine eigene Regel zu: wer in
       shared_with steht, darf seine eigene Zeile löschen. Das Löschen
       trifft nur diese eine Zeile — die Checkliste selbst und die
       Freigaben an andere bleiben unberührt. */
    async verlasseFreigabe(clId) {
      const auth = useAuth();
      const r = await supabase.from("checklist_shares").delete()
        .eq("checklist_id", clId).eq("shared_with", auth.user.id).select("id");
      if (r.error || !r.data?.length) return false;
      if (this.offen && this.offen.id === clId) this.schliesse();
      await this.ladeListe();
      return true;
    },

    /* Einen Eintrag von der Startseite aus abhaken. Die Zählerstände
       werden mitgeführt, damit Ring und Zahlen sofort stimmen, ohne
       dass alles neu geladen werden muss. */
    async hakeAbVonStart(eintrag) {
      const auth = useAuth();
      const r = await supabase.from("checklist_items").update({
        is_checked: true, checked_at: new Date().toISOString(), checked_by: auth.user.id
      }).eq("id", eintrag.id);
      if (r.error) return false;

      /* Beide Sätze nachführen: den der Startseite und, falls dieselbe
         Liste gerade im Reiter steht, auch den. */
      for (const satz of [this.startFortschritt, this.fortschritt]) {
        const f = satz[eintrag._cl];
        if (f) f.erledigt++;
      }
      this.startNaechste = this.startNaechste.filter(e => e.id !== eintrag.id);
      this.naechste = this.naechste.filter(e => e.id !== eintrag.id);
      /* Ist dieselbe Liste gerade offen, dort ebenfalls nachziehen. */
      if (this.offen && this.offen.id === eintrag._cl) {
        for (const l of [this.ohneKategorie, ...Object.values(this.eintraegeNachKat)]) {
          const t = (l || []).find(i => i.id === eintrag.id);
          if (t) { t.is_checked = true; break; }
        }
      }
      return true;
    },

    // ---------- Detail ----------
    async oeffne(id) {
      this.laedtDetail = true;
      try {
        const auth = useAuth();
        const [clR, katR, ohneR, freigabeR] = await Promise.all([
          supabase.from("checklists").select("*").eq("id", id).single(),
          supabase.from("checklist_categories").select("*").eq("checklist_id", id).order("sort_order"),
          supabase.from("checklist_items").select("*").eq("checklist_id", id).is("category_id", null).order("sort_order"),
          supabase.from("checklist_shares").select("permission")
            .eq("checklist_id", id).eq("shared_with", auth.user.id).maybeSingle()
        ]);
        this.offen = clR.data || null;
        /* Im Zweifel das schwächste Recht: lieber einen Knopf zu wenig
           zeigen als einen, der nichts bewirkt. */
        this.offenRecht = this.offen && this.offen.owner_id === auth.user.id
          ? "owner"
          : (freigabeR.data?.permission || "read");
        this.kategorien = katR.data || [];
        this.ohneKategorie = ohneR.data || [];
        const katIds = this.kategorien.map(k => k.id);
        const itR = katIds.length
          ? await supabase.from("checklist_items").select("*").in("category_id", katIds).order("sort_order")
          : {data: []};
        const nach = {};
        this.kategorien.forEach(k => { nach[k.id] = []; });
        (itR.data || []).forEach(it => { (nach[it.category_id] = nach[it.category_id] || []).push(it); });
        this.eintraegeNachKat = nach;
      } finally { this.laedtDetail = false; }
    },
    schliesse() { this.offen = null; this.kategorien = []; this.eintraegeNachKat = {}; this.ohneKategorie = []; },

    _liste(katId) { return katId ? (this.eintraegeNachKat[katId] || []) : this.ohneKategorie; },

    /* Abhaken zeigt sofort an und nimmt bei Fehlschlag zurück: sonst
       stünde der Haken da, ohne je gespeichert zu sein, und wäre beim
       nächsten Laden weg. Den Hinweis zeigt der Schreibwächter. */
    async schalteEintrag(it) {
      const auth = useAuth();
      const neu = !it.is_checked;
      it.is_checked = neu;
      const r = await supabase.from("checklist_items").update({
        is_checked: neu,
        checked_at: neu ? new Date().toISOString() : null,
        checked_by: neu ? auth.user.id : null
      }).eq("id", it.id);
      if (r.error) { it.is_checked = !neu; return false; }
      return true;
    },

    async benenneEintrag(it, titel) {
      const alt = it.title;
      if (!titel || titel === alt) return;
      it.title = titel;
      const r = await supabase.from("checklist_items").update({title: titel}).eq("id", it.id);
      if (r.error) it.title = alt;
    },

    async fuegeEintragHinzu(katId, titel) {
      if (!titel) return;
      const liste = this._liste(katId);
      const satz = {
        title: titel, is_checked: false,
        sort_order: (liste.length ? Math.max(...liste.map(i => i.sort_order || 0)) : 0) + 10,
        ...(katId ? {category_id: katId} : {checklist_id: this.offen.id})
      };
      const {data, error} = await supabase.from("checklist_items").insert(satz).select().single();
      if (!error && data) liste.push(data);
    },

    /* Löschen ohne Rückfrage, dafür mit Rückgängig: ein Griff weniger im
       Alltag, und der Fehlgriff bleibt behebbar. */
    async loescheEintrag(it, katId) {
      const ui = useUi();
      const sicherung = {...it};
      const liste = this._liste(katId);
      const pos = liste.findIndex(x => x.id === it.id);
      if (pos < 0) return;
      liste.splice(pos, 1);
      const r = await supabase.from("checklist_items").delete().eq("id", it.id);
      if (r.error) { liste.splice(pos, 0, sicherung); return; }
      ui.zeigeToastMitAktion("\u201e" + it.title + "\u201c gel\u00f6scht", "R\u00fcckg\u00e4ngig", async () => {
        const ins = await supabase.from("checklist_items").insert(sicherung);
        if (!ins.error) this._liste(katId).splice(pos, 0, sicherung);
      });
    },

    async fuegeKategorieHinzu(titel) {
      if (!titel || !this.offen) return;
      const satz = {
        checklist_id: this.offen.id, title: titel,
        sort_order: (this.kategorien.length ? Math.max(...this.kategorien.map(k => k.sort_order || 0)) : 0) + 10
      };
      const {data, error} = await supabase.from("checklist_categories").insert(satz).select().single();
      if (!error && data) { this.kategorien.push(data); this.eintraegeNachKat[data.id] = []; }
    },

    async benenneKategorie(kat, titel) {
      const alt = kat.title;
      if (!titel || titel === alt) return;
      kat.title = titel;
      const r = await supabase.from("checklist_categories").update({title: titel}).eq("id", kat.id);
      if (r.error) kat.title = alt;
    },

    /* Bei Kategorien bleibt die Rückfrage, weil viele Einträge auf einmal
       verschwinden. Gesichert wird trotzdem, sonst gäbe es nach einem
       versehentlichen Ja nichts zurückzuholen. */
    async loescheKategorie(kat) {
      const ui = useUi();
      const sicherungKat = {...kat};
      const sicherungItems = [...(this.eintraegeNachKat[kat.id] || [])];
      const pos = this.kategorien.findIndex(k => k.id === kat.id);

      ui.zeigeLader("L\u00f6sche\u2026");
      const d1 = await supabase.from("checklist_items").delete().eq("category_id", kat.id);
      const d2 = await supabase.from("checklist_categories").delete().eq("id", kat.id);
      ui.schliesseLader();
      if (d1.error || d2.error) return;

      this.kategorien.splice(pos, 1);
      delete this.eintraegeNachKat[kat.id];

      const was = sicherungItems.length
        ? "Kategorie und " + sicherungItems.length + (sicherungItems.length === 1 ? " Eintrag" : " Eintr\u00e4ge") + " gel\u00f6scht"
        : "Kategorie gel\u00f6scht";
      ui.zeigeToastMitAktion(was, "R\u00fcckg\u00e4ngig", async () => {
        ui.zeigeLader("Stelle wieder her\u2026");
        const c = await supabase.from("checklist_categories").insert(sicherungKat);
        if (!c.error && sicherungItems.length) await supabase.from("checklist_items").insert(sicherungItems);
        ui.schliesseLader();
        if (!c.error) {
          this.kategorien.splice(pos, 0, sicherungKat);
          this.eintraegeNachKat[sicherungKat.id] = sicherungItems;
        }
      });
    },

    async benenneCheckliste(titel) {
      if (!titel || !this.offen) return;
      const alt = this.offen.title;
      this.offen.title = titel;
      const r = await supabase.from("checklists").update({title: titel}).eq("id", this.offen.id);
      if (r.error) { this.offen.title = alt; return; }
      const inListe = this.liste.find(c => c.id === this.offen.id);
      if (inListe) inListe.title = titel;
    },

    async speichereReihenfolge(katId) {
      const liste = this._liste(katId);
      await Promise.all(liste.map((it, i) =>
        supabase.from("checklist_items").update({sort_order: (i + 1) * 10}).eq("id", it.id)));
    },
    async speichereKategorieReihenfolge() {
      await Promise.all(this.kategorien.map((k, i) =>
        supabase.from("checklist_categories").update({sort_order: (i + 1) * 10}).eq("id", k.id)));
    },

    // ---------- Checkliste als Ganzes ----------
    /* Beim Anlegen wird aus dem Titel ein Symbol geraten — „Reise nach
       Australien“ bekommt die Flagge, „Wocheneinkauf“ den Einkaufswagen.
       Nur beim Anlegen und nur, wenn noch keines gesetzt ist: eine
       einmal selbst gewählte Wahl wird nie überschrieben. Passt nichts,
       bleibt es leer — lieber keines als ein falsches. */
    async erstelle(titel, beschreibung = "") {
      const auth = useAuth();
      const {data, error} = await supabase.from("checklists").insert({
        title: titel, description: beschreibung, icon: rateSymbol(titel),
        owner_id: auth.user.id, organization_id: auth.orgId, archived: false
      }).select().single();
      if (error) return null;
      await this.ladeListe();
      return data;
    },

    /* Archivieren setzt archived und deleted_at zusammen: die Liste
       filtert über archived, die Archivansicht sortiert über deleted_at.
       Gelöscht wird dabei nichts — Wiederherstellen nimmt beides zurück. */
    async archiviere(id) {
      const auth = useAuth();
      await supabase.from("checklists").update({
        archived: true, deleted_at: new Date().toISOString(), deleted_by: auth.user.id
      }).eq("id", id);
      if (this.offen?.id === id) this.schliesse();
      await this.ladeListe();
    },

    /* Aus einem eingerückten Text eine ganze Checkliste bauen: Zeilen
       ohne führenden Strich sind Kategorien, Zeilen mit Strich die
       Einträge darunter. Wird vom Onboarding und vom Import benutzt. */
    async erstelleAusText({titel, icon, beschreibung, text}) {
      const auth = useAuth();
      const {data: neu, error} = await supabase.from("checklists").insert({
        organization_id: auth.orgId, owner_id: auth.user.id,
        title: titel, description: beschreibung || "",
        /* Auch hier darf der Inhalt mitreden: die Zeilen des Textes
           sind die Einträge, aus denen geraten wird. */
        icon: icon || rateSymbolAusInhalt(titel, String(text || "").split("\n")
          .map(z => z.trim().replace(/^-\s*/, "")).filter(Boolean)),
        archived: false
      }).select().single();
      if (error || !neu) return null;

      let aktuelleKat = null, katSort = 10, eintragSort = 10;
      for (const roh of String(text || "").split("\n")) {
        const zeile = roh.trim();
        if (!zeile) continue;
        if (zeile.startsWith("-")) {
          const t = zeile.replace(/^-\s*/, "");
          if (!t) continue;
          await supabase.from("checklist_items").insert(
            aktuelleKat
              ? {category_id: aktuelleKat, title: t, sort_order: eintragSort}
              : {checklist_id: neu.id, category_id: null, title: t, sort_order: eintragSort});
          eintragSort += 10;
        } else {
          const {data: kat} = await supabase.from("checklist_categories")
            .insert({checklist_id: neu.id, title: zeile, sort_order: katSort}).select().single();
          aktuelleKat = kat?.id || null;
          katSort += 10; eintragSort = 10;
        }
      }
      await this.ladeListe();
      return neu.id;
    },

    /* Aus der Struktur, die der Import liefert:
       {title, categories:[{title, items:[...]}], uncategorized:[...]} */
    async erstelleAusStruktur({titel, kategorien = [], ohne = [], icon = null}) {
      const auth = useAuth();
      const {data: neu, error} = await supabase.from("checklists").insert({
        organization_id: auth.orgId, owner_id: auth.user.id,
        title: titel || "Importierte Checkliste", description: "", archived: false,
        /* Beim Import ist das Symbol in der Vorschau schon gewählt —
           dann gilt diese Wahl. Sonst aus Titel und Inhalt raten. */
        icon: icon || rateSymbolAusInhalt(titel, [
          ...kategorien.flatMap(k => [k.titel, ...(k.eintraege || [])]), ...ohne
        ])
      }).select().single();
      if (error || !neu) return null;

      let katSort = 10;
      for (const kat of kategorien) {
        const {data: k} = await supabase.from("checklist_categories")
          .insert({checklist_id: neu.id, title: kat.titel || "Kategorie", sort_order: katSort})
          .select().single();
        katSort += 10;
        const eintraege = (kat.eintraege || []).filter(Boolean);
        if (k && eintraege.length) {
          await supabase.from("checklist_items").insert(eintraege.map((t, i) => ({
            category_id: k.id, title: String(t), sort_order: (i + 1) * 10
          })));
        }
      }
      const rest = ohne.filter(Boolean);
      if (rest.length) {
        await supabase.from("checklist_items").insert(rest.map((t, i) => ({
          checklist_id: neu.id, category_id: null, title: String(t), sort_order: (i + 1) * 10
        })));
      }
      await this.ladeListe();
      return neu.id;
    },

    async setzeIcon(id, zeichen) {
      const {error} = await supabase.from("checklists").update({icon: zeichen}).eq("id", id);
      if (error) return false;
      if (this.offen?.id === id) this.offen.icon = zeichen;
      const inListe = this.liste.find(c => c.id === id);
      if (inListe) inListe.icon = zeichen;
      return true;
    },

    async ladeArchiv() {
      const auth = useAuth();
      this.laedtArchiv = true;
      try {
        /* archived unterscheidet Archiv von Papierkorb: beide tragen
           ein deleted_at, aber nur das Archiv ist bewusst abgelegt. */
        const {data} = await supabase.from("checklists").select("*")
          .eq("owner_id", auth.user.id)
          .eq("archived", true)
          .not("deleted_at", "is", null)
          .order("deleted_at", {ascending: false});
        this.archiv = data || [];
      } finally { this.laedtArchiv = false; }
    },

    async stelleWiederHer(id) {
      await supabase.from("checklists").update({archived: false, deleted_at: null, deleted_by: null}).eq("id", id);
      await Promise.all([this.ladeArchiv(), this.ladeListe()]);
    },

    /* Duplizieren kopiert Kategorien und Einträge, setzt aber alle Haken
       zurück: eine Kopie ist zum erneuten Durchgehen da. */
    async dupliziere(id, titel) {
      const auth = useAuth();
      const {data: quelle} = await supabase.from("checklists").select("*").eq("id", id).single();
      if (!quelle) return null;
      const {data: neu, error} = await supabase.from("checklists").insert({
        organization_id: auth.orgId, owner_id: auth.user.id,
        title: titel, description: quelle.description, icon: quelle.icon, archived: false
      }).select().single();
      if (error || !neu) return null;

      const {data: kats} = await supabase.from("checklist_categories")
        .select("*").eq("checklist_id", id).order("sort_order");
      for (const kat of kats || []) {
        const {data: neueKat} = await supabase.from("checklist_categories")
          .insert({checklist_id: neu.id, title: kat.title, sort_order: kat.sort_order}).select().single();
        if (!neueKat) continue;
        const {data: items} = await supabase.from("checklist_items")
          .select("*").eq("category_id", kat.id).order("sort_order");
        if (items?.length) {
          await supabase.from("checklist_items").insert(items.map(i => ({
            category_id: neueKat.id, title: i.title, sort_order: i.sort_order, is_checked: false
          })));
        }
      }
      const {data: ohne} = await supabase.from("checklist_items")
        .select("*").eq("checklist_id", id).is("category_id", null).order("sort_order");
      if (ohne?.length) {
        await supabase.from("checklist_items").insert(ohne.map(i => ({
          checklist_id: neu.id, category_id: null, title: i.title, sort_order: i.sort_order, is_checked: false
        })));
      }
      await this.ladeListe();
      return neu;
    },

    /* Aus einer Checkliste eine Vorlage machen. Einträge ohne Kategorie
       bekommen in der Vorlage eine eigene, weil Vorlagen nur
       kategorisierte Einträge kennen. */
    async alsVorlageSpeichern(id, titel) {
      const auth = useAuth();
      const {data: quelle} = await supabase.from("checklists").select("*").eq("id", id).single();
      if (!quelle) return false;
      const {data: tpl, error} = await supabase.from("templates").insert({
        organization_id: auth.orgId, owner_id: auth.user.id,
        title: titel, description: quelle.description || "", icon: quelle.icon || "\ud83d\udcc2"
      }).select().single();
      if (error || !tpl) return false;

      const {data: kats} = await supabase.from("checklist_categories")
        .select("*").eq("checklist_id", id).order("sort_order");
      for (const kat of kats || []) {
        const {data: neueKat} = await supabase.from("template_categories")
          .insert({template_id: tpl.id, title: kat.title, sort_order: kat.sort_order}).select().single();
        if (!neueKat) continue;
        const {data: items} = await supabase.from("checklist_items")
          .select("*").eq("category_id", kat.id).order("sort_order");
        if (items?.length) {
          await supabase.from("template_items").insert(items.map(i => ({
            category_id: neueKat.id, title: i.title, sort_order: i.sort_order
          })));
        }
      }
      const {data: ohne} = await supabase.from("checklist_items")
        .select("*").eq("checklist_id", id).is("category_id", null).order("sort_order");
      if (ohne?.length) {
        const {data: sammel} = await supabase.from("template_categories")
          .insert({template_id: tpl.id, title: "Weitere Punkte", sort_order: 9999}).select().single();
        if (sammel) {
          await supabase.from("template_items").insert(ohne.map(i => ({
            category_id: sammel.id, title: i.title, sort_order: i.sort_order
          })));
        }
      }
      return true;
    },

    /* Reihenfolge nach dem Ziehen: erst im Zustand verschieben, damit die
       Anzeige sofort stimmt, dann die neuen Werte speichern. */
    async verschiebeEintrag(katId, von, nach) {
      const liste = this._liste(katId);
      if (von === nach || von < 0 || nach < 0 || nach >= liste.length) return;
      const [weg] = liste.splice(von, 1);
      liste.splice(nach, 0, weg);
      await this.speichereReihenfolge(katId);
    },
    async verschiebeKategorie(von, nach) {
      if (von === nach || nach < 0 || nach >= this.kategorien.length) return;
      const [weg] = this.kategorien.splice(von, 1);
      this.kategorien.splice(nach, 0, weg);
      await this.speichereKategorieReihenfolge();
    },

    /* Löschen legt zunächst nur ab. Fünf Listen waren an einem
       Nachmittag unwiderruflich weg — ein Bestätigungsdialog allein
       hilft dagegen wenig, wenn man ihn fünfmal hintereinander
       wegklickt. Endgültig entfernt wird erst im Papierkorb.

       archived bleibt dabei false: daran unterscheiden sich Papierkorb
       (versehentlich weg) und Archiv (bewusst abgelegt). */
    async inDenPapierkorb(id) {
      const auth = useAuth();
      /* Kein owner_id-Filter mehr: wer volle Rechte auf einer geteilten
         Liste hat, darf sie auch löschen. Wer nicht, scheitert am
         Trigger in der Datenbank — und der ist die verlässliche
         Instanz, nicht diese Zeile. Gelöschtes landet im Papierkorb
         der Besitzerin oder des Besitzers; „Rückgängig“ funktioniert
         für beide. */
      const r = await supabase.from("checklists").update({
        deleted_at: new Date().toISOString(), deleted_by: auth.user.id
      }).eq("id", id).select("id");
      if (r.error || !r.data?.length) return false;
      if (this.offen?.id === id) this.schliesse();
      await this.ladeListe();
      return true;
    },

    async ausPapierkorb(id) {
      const r = await supabase.from("checklists")
        .update({deleted_at: null, deleted_by: null}).eq("id", id).select("id");
      if (r.error || !r.data?.length) return false;
      await Promise.all([this.ladePapierkorb(), this.ladeListe()]);
      return true;
    },

    async ladePapierkorb() {
      const auth = useAuth();
      this.laedtPapierkorb = true;
      try {
        const {data} = await supabase.from("checklists").select("*")
          .eq("owner_id", auth.user.id)
          .eq("archived", false)
          .not("deleted_at", "is", null)
          .order("deleted_at", {ascending: false});
        this.papierkorb = data || [];
      } finally { this.laedtPapierkorb = false; }
    },

    /* Das eigentliche Löschen — nur noch aus dem Papierkorb heraus. */
    async endgueltigLoeschen(id) {
      const kats = await supabase.from("checklist_categories").select("id").eq("checklist_id", id);
      const katIds = (kats.data || []).map(c => c.id);
      if (katIds.length) await supabase.from("checklist_items").delete().in("category_id", katIds);
      await supabase.from("checklist_items").delete().eq("checklist_id", id).is("category_id", null);
      await supabase.from("checklist_categories").delete().eq("checklist_id", id);
      await supabase.from("checklists").delete().eq("id", id);
      await Promise.all([this.ladePapierkorb(), this.ladeListe()]);
    },

    async leerePapierkorb() {
      for (const c of [...this.papierkorb]) await this.endgueltigLoeschen(c.id);
    },

    /* Die Daten, die der PDF-Export braucht — in der Reihenfolge, in der
       sie auch auf dem Bildschirm stehen. */
    pdfDaten() {
      const bloecke = [];
      if (this.ohneKategorie.length) bloecke.push({titel: "Ohne Kategorie", eintraege: this.ohneKategorie});
      this.kategorien.forEach(k => bloecke.push({titel: k.title, eintraege: this.eintraegeNachKat[k.id] || []}));
      return {titel: this.offen?.title || "Checkliste", beschreibung: this.offen?.description || "", bloecke};
    }
  }
});
