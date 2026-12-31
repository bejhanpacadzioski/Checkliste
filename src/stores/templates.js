import {defineStore} from "pinia";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "./auth.js";
import {useChecklists} from "./checklists.js";

/* Vorlagen sind Baupläne für Checklisten: Kategorien und Einträge ohne
   Haken. "Global" sind die mitgelieferten, die alle sehen. */
export const useTemplates = defineStore("templates", {
  state: () => ({liste: [], laedt: false}),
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

    async loesche(id) {
      await supabase.from("templates").update({deleted_at: new Date().toISOString()}).eq("id", id);
      await this.lade();
    }
  }
});
