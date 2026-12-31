import {defineStore} from "pinia";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "./auth.js";

/* Kategorien und Status einer Reise. Beides steht hier statt in der
   Ansicht, weil auch die Sortierung und die Summen darauf aufbauen. */
export const KATEGORIEN = {
  accommodation:    {icon: "🏨", label: "Unterkunft"},
  flight_out:       {icon: "✈️", label: "Hinflug"},
  flight_return:    {icon: "🔙", label: "Rückflug"},
  flight_combined:  {icon: "↔️", label: "Hin- und Rückflug"},
  activity:         {icon: "🎟️", label: "Aktivität"},
  other:            {icon: "📌", label: "Weiteres"}
};

export const STATUS = {
  open:     {label: "Offen",     farbe: "var(--muted)"},
  favorite: {label: "Favorit",   farbe: "#f59e0b"},
  booked:   {label: "Gebucht",   farbe: "var(--success)"},
  rejected: {label: "Abgelehnt", farbe: "var(--danger)"}
};

export const useTrips = defineStore("trips", {
  state: () => ({
    liste: [], laedt: true,
    offen: null, posten: [], bewertungen: {}, laedtDetail: false
  }),

  getters: {
    /* Nach Kategorie gruppiert, in der Reihenfolge von KATEGORIEN. */
    nachKategorie(state) {
      const gruppen = [];
      for (const [schluessel, meta] of Object.entries(KATEGORIEN)) {
        const posten = state.posten.filter(p => (p.category || "other") === schluessel);
        if (posten.length) gruppen.push({schluessel, ...meta, posten});
      }
      const unbekannt = state.posten.filter(p => !KATEGORIEN[p.category || "other"]);
      if (unbekannt.length) gruppen.push({schluessel: "?", icon: "📌", label: "Weiteres", posten: unbekannt});
      return gruppen;
    },
    /* Summe der gebuchten Angebote, je Währung getrennt: Beträge in
       verschiedenen Währungen zu addieren ergäbe eine falsche Zahl. */
    gebuchteSumme(state) {
      const summen = {};
      state.posten.filter(p => p.status === "booked" && p.price)
        .forEach(p => {
          const w = p.currency || "CHF";
          summen[w] = (summen[w] || 0) + Number(p.price);
        });
      return summen;
    }
  },

  actions: {
    async lade() {
      this.laedt = true;
      try {
        const {data} = await supabase.from("trips").select("*")
          .is("deleted_at", null).order("created_at", {ascending: false});
        this.liste = data || [];
      } finally { this.laedt = false; }
    },

    async oeffne(reise) {
      this.offen = reise;
      this.laedtDetail = true;
      try {
        const {data} = await supabase.from("trip_items").select("*")
          .eq("trip_id", reise.id).order("sort_order").order("created_at");
        this.posten = data || [];
        await this.ladeBewertungen();
      } finally { this.laedtDetail = false; }
    },

    schliesse() { this.offen = null; this.posten = []; this.bewertungen = {}; },

    /* Bewertungen aller Mitreisenden zu den Angeboten dieser Reise. */
    async ladeBewertungen() {
      const ids = this.posten.map(p => p.id);
      if (!ids.length) { this.bewertungen = {}; return; }
      const {data} = await supabase.from("trip_item_ratings").select("*").in("item_id", ids);
      const nach = {};
      (data || []).forEach(b => { (nach[b.item_id] ||= []).push(b); });
      this.bewertungen = nach;
    },

    schnitt(postenId) {
      const b = this.bewertungen[postenId];
      if (!b?.length) return null;
      return Math.round((b.reduce((s, x) => s + x.rating, 0) / b.length) * 10) / 10;
    },
    eigeneBewertung(postenId) {
      const auth = useAuth();
      return (this.bewertungen[postenId] || []).find(b => b.user_id === auth.user?.id) || null;
    },

    async speichereBewertung(postenId, note, kommentar) {
      const auth = useAuth();
      const {error} = await supabase.from("trip_item_ratings").upsert({
        item_id: postenId, user_id: auth.user.id, rating: note,
        comment: kommentar || null, updated_at: new Date().toISOString()
      }, {onConflict: "item_id,user_id"});
      if (!error) await this.ladeBewertungen();
      return !error;
    },

    async erstelleReise(felder) {
      const auth = useAuth();
      const {data, error} = await supabase.from("trips").insert({
        ...felder, owner_id: auth.user.id, created_by: auth.user.id, organization_id: auth.orgId
      }).select().single();
      if (error) return null;
      await this.lade();
      return data;
    },

    async speichereReise(id, felder) {
      const {error} = await supabase.from("trips").update(felder).eq("id", id);
      if (error) return false;
      if (this.offen?.id === id) Object.assign(this.offen, felder);
      await this.lade();
      return true;
    },

    /* Reisen werden wie Checklisten nur als gelöscht markiert, nicht
       wirklich entfernt. */
    async loescheReise(id) {
      const {error} = await supabase.from("trips")
        .update({deleted_at: new Date().toISOString()}).eq("id", id);
      if (error) return false;
      if (this.offen?.id === id) this.schliesse();
      await this.lade();
      return true;
    },

    async speicherePosten(felder, id = null) {
      const auth = useAuth();
      const r = id
        ? await supabase.from("trip_items").update(felder).eq("id", id)
        : await supabase.from("trip_items").insert({...felder, created_by: auth.user.id});
      if (r.error) return false;
      if (this.offen) await this.oeffne(this.offen);
      return true;
    },

    async setzeStatus(posten, status) {
      const vorher = posten.status;
      posten.status = status;                       // sofort sichtbar
      const {error} = await supabase.from("trip_items").update({status}).eq("id", posten.id);
      if (error) posten.status = vorher;            // beim Fehler zurück
      return !error;
    },

    async loeschePosten(posten) {
      const sicherung = {...posten};
      this.posten = this.posten.filter(p => p.id !== posten.id);
      const {error} = await supabase.from("trip_items").delete().eq("id", posten.id);
      if (error) { this.posten.push(sicherung); return null; }
      return sicherung;
    },

    async stellePostenWiederHer(sicherung) {
      const {error} = await supabase.from("trip_items").insert(sicherung);
      if (!error && this.offen) await this.oeffne(this.offen);
      return !error;
    }
  }
});
