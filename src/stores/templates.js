import {defineStore} from "pinia";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "./auth.js";
import {useChecklists} from "./checklists.js";

/* Vorlagen sind Baupläne für Checklisten: Kategorien und Einträge ohne
   Haken. "Global" sind die mitgelieferten, die alle sehen. */
export const useTemplates = defineStore("templates", {
  state: () => ({liste: [], laedt: false, offen: null, kategorien: [], laedtDetail: false}),
  getters: {
    global: s => s.liste.filter(t => t.is_global),
    eigene() {
      const auth = useAuth();
      return this.liste.filter(t => !t.is_global && t.owner_id === auth.user?.id);
    }
  },
  actions: {
    async lade() {
      this.laedt = true;
      try {
        const {data} = await supabase.from("templates").select("*").is("deleted_at", null).order("title");
        this.liste = data || [];
      } finally { this.laedt = false; }
    },

    /* Aus einer Vorlage eine Checkliste bauen: Kategorien und Einträge
       werden kopiert, nicht verknüpft — spätere Änderungen an der
       Vorlage sollen bestehende Checklisten nicht verändern. */
    async erstelleCheckliste(tpl) {
      const auth = useAuth();
      const cl = useChecklists();
      const {data: neu, error} = await supabase.from("checklists").insert({
        title: tpl.title, description: tpl.description || "",
        owner_id: auth.user.id, organization_id: auth.orgId, archived: false
      }).select().single();
      if (error || !neu) return null;

      const {data: kats} = await supabase.from("template_categories")
        .select("*").eq("template_id", tpl.id).order("sort_order");
      for (const k of kats || []) {
        const {data: neueKat} = await supabase.from("checklist_categories").insert({
          checklist_id: neu.id, title: k.title, sort_order: k.sort_order
        }).select().single();
        if (!neueKat) continue;
        const {data: items} = await supabase.from("template_items")
          .select("*").eq("category_id", k.id).order("sort_order");
        if (items && items.length) {
          await supabase.from("checklist_items").insert(items.map(i => ({
            category_id: neueKat.id, title: i.title, is_checked: false, sort_order: i.sort_order
          })));
        }
      }
      await cl.ladeListe();
      return neu;
    },

    /* Bearbeiten: eine Vorlage mit ihren Kategorien und Einträgen
       laden. Mitgelieferte Vorlagen (is_global) gehören niemandem und
       werden nicht verändert — daraus macht man eine eigene Kopie. */
    async oeffne(tpl) {
      this.offen = tpl;
      this.laedtDetail = true;
      try {
        const {data: kats} = await supabase.from("template_categories")
          .select("*").eq("template_id", tpl.id).order("sort_order");
        const liste = kats || [];
        const ids = liste.map(k => k.id);
        let items = [];
        if (ids.length) {
          const {data} = await supabase.from("template_items")
            .select("*").in("category_id", ids).order("sort_order");
          items = data || [];
        }
        this.kategorien = liste.map(k => ({...k, eintraege: items.filter(i => i.category_id === k.id)}));
      } finally { this.laedtDetail = false; }
    },

    schliesse() { this.offen = null; this.kategorien = []; },

    darfBearbeiten(tpl) {
      const auth = useAuth();
      return !!tpl && !tpl.is_global && tpl.owner_id === auth.user?.id;
    },

    async erstelleLeer(titel) {
      const auth = useAuth();
      const {data, error} = await supabase.from("templates").insert({
        title: titel, description: "", organization_id: auth.orgId,
        owner_id: auth.user.id, is_global: false
      }).select().single();
      if (error) return null;
      await this.lade();
      return data;
    },

    async benenne(id, titel) {
      const {error} = await supabase.from("templates").update({title: titel}).eq("id", id);
      if (error) return false;
      if (this.offen?.id === id) this.offen.title = titel;
      await this.lade();
      return true;
    },

    async neueKategorie(titel) {
      const sort = (this.kategorien.at(-1)?.sort_order || 0) + 10;
      const {data, error} = await supabase.from("template_categories")
        .insert({template_id: this.offen.id, title: titel, sort_order: sort}).select().single();
      if (error || !data) return false;
      this.kategorien.push({...data, eintraege: []});
      return true;
    },

    async benenneKategorie(kat, titel) {
      const vorher = kat.title;
      kat.title = titel;
      const {error} = await supabase.from("template_categories").update({title: titel}).eq("id", kat.id);
      if (error) kat.title = vorher;
      return !error;
    },

    async loescheKategorie(kat) {
      const {error} = await supabase.from("template_categories").delete().eq("id", kat.id);
      if (error) return false;
      this.kategorien = this.kategorien.filter(k => k.id !== kat.id);
      return true;
    },

    async neuerEintrag(kat, titel) {
      const sort = (kat.eintraege.at(-1)?.sort_order || 0) + 10;
      const {data, error} = await supabase.from("template_items")
        .insert({category_id: kat.id, title: titel, sort_order: sort}).select().single();
      if (error || !data) return false;
      kat.eintraege.push(data);
      return true;
    },

    async benenneEintrag(kat, eintrag, titel) {
      const vorher = eintrag.title;
      eintrag.title = titel;
      const {error} = await supabase.from("template_items").update({title: titel}).eq("id", eintrag.id);
      if (error) eintrag.title = vorher;
      return !error;
    },

    async loescheEintrag(kat, eintrag) {
      const {error} = await supabase.from("template_items").delete().eq("id", eintrag.id);
      if (error) return false;
      kat.eintraege = kat.eintraege.filter(e => e.id !== eintrag.id);
      return true;
    },

    async loesche(id) {
      await supabase.from("templates").update({deleted_at: new Date().toISOString()}).eq("id", id);
      if (this.offen?.id === id) this.schliesse();
      await this.lade();
    }
  }
});
