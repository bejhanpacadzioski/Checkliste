import {defineStore} from "pinia";
import {supabase} from "../lib/supabase.js";
import {useAuth} from "./auth.js";
import {istEmail, normEmail} from "../lib/format.js";

/* Teilen geht ausschliesslich über eine getippte E-Mail-Adresse.

   Zwei bewusste Einschränkungen gegenüber der früheren Fassung:

   1. Keine Vorschlagsliste mehr. Die zeigte Adressen von Personen, mit
      denen schon einmal geteilt wurde. Das ist bequem, verrät aber beim
      Tippen fremde Adressen — und sobald die App Kunden hat, ist das
      eine Datenweitergabe, die niemand bestellt hat.

   2. Keine Einladung an Adressen ohne Konto mehr. Vorher wurde eine
      Einladung hinterlegt und beim Registrieren eingelöst. Das heisst:
      eine beliebige Adresse liess sich mit Inhalten verknüpfen, ohne
      dass ihr Inhaber je zugestimmt hat. Jetzt ist eine Freigabe nur an
      bestehende Konten möglich, und wer keines hat, bekommt eine klare
      Meldung statt einer stillen Vormerkung. */
export const useSharing = defineStore("sharing", {
  state: () => ({
    offenFuer: null,        // Checklisten-Id oder null
    freigaben: [],
    laedt: false,
    meldung: null           // {text, art:"ok"|"fehler"}
  }),
  actions: {
    async oeffne(clId) {
      this.offenFuer = clId;
      this.meldung = null;
      await this.lade();
    },
    schliesse() { this.offenFuer = null; this.freigaben = []; this.meldung = null; },

    async lade() {
      if (!this.offenFuer) return;
      this.laedt = true;
      try {
        const {data} = await supabase.from("checklist_shares")
          .select("*").eq("checklist_id", this.offenFuer);
        const shares = data || [];
        const ids = [...new Set(shares.map(s => s.shared_with).filter(Boolean))];
        let profile = {};
        if (ids.length) {
          const {data: ps} = await supabase.from("profiles").select("id,display_name,email").in("id", ids);
          (ps || []).forEach(p => { profile[p.id] = p; });
        }
        this.freigaben = shares.map(s => ({...s, profil: profile[s.shared_with] || null}));
      } finally { this.laedt = false; }
    },

    /* Gibt null zurück, wenn alles geklappt hat, sonst den Meldungstext. */
    async teile(email, permission) {
      const auth = useAuth();
      const adresse = normEmail(email);

      if (!adresse) return this._fehler("Bitte eine E-Mail-Adresse eingeben.");
      if (!istEmail(adresse)) return this._fehler("Diese E-Mail-Adresse sieht nicht g\u00fcltig aus.");
      if (adresse === normEmail(auth.user?.email)) return this._fehler("Du kannst nicht mit dir selbst teilen.");

      this.laedt = true;
      try {
        const {data: found, error: lookupErr} = await supabase.rpc("lookup_profile_by_email", {p_email: adresse});
        if (lookupErr) throw lookupErr;
        const ziel = Array.isArray(found) ? found[0] : found;

        if (!ziel) {
          return this._fehler("Zu " + adresse + " gibt es kein Konto. Teilen ist nur mit Personen m\u00f6glich, "
            + "die bereits registriert sind \u2014 bitte die Person erst einladen, sich anzumelden.");
        }
        if (this.freigaben.some(f => f.shared_with === ziel.id)) {
          return this._fehler("Mit dieser Person ist die Checkliste bereits geteilt.");
        }

        const {error} = await supabase.from("checklist_shares").insert({
          checklist_id: this.offenFuer, shared_with: ziel.id,
          permission, created_by: auth.user.id
        });
        if (error) throw error;

        await this.lade();
        this.meldung = {text: "Freigabe hinzugef\u00fcgt f\u00fcr " + (ziel.display_name || adresse), art: "ok"};
        return null;
      } catch (e) {
        return this._fehler(e.message || "Freigabe konnte nicht gespeichert werden.");
      } finally { this.laedt = false; }
    },

    async aendereRecht(shareId, permission) {
      await supabase.from("checklist_shares").update({permission}).eq("id", shareId);
      await this.lade();
    },

    async entferne(shareId) {
      await supabase.from("checklist_shares").delete().eq("id", shareId);
      await this.lade();
    },

    _fehler(text) { this.meldung = {text, art: "fehler"}; return text; }
  }
});
