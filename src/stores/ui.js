import {defineStore} from "pinia";

/* Alles, was die App dem Nutzer meldet: kurze Hinweise, der Hinweis mit
   Rückgängig, die Warnleiste bei fehlgeschlagenem Speichern, der Lade-
   schleier und die Dialoge. Früher lagen diese fünf Dinge als einzelne
   Funktionen zwischen der Fachlogik; als Store sind sie an einer Stelle
   und ohne Browser prüfbar. */
export const useUi = defineStore("ui", {
  state: () => ({
    toast: null,            // {text, aktion:{label,fn}|null}
    saveAlert: "",
    loading: null,          // null oder Text
    modal: null,            // {art, titel, sub, ...} — von den Dialogen gesetzt
    _toastTimer: null
  }),
  actions: {
    zeigeToast(text, dauer = 2400) {
      this._setToast({text, aktion: null}, dauer);
    },
    /* Hinweis mit Rückgängig: ersetzt bei Einzeleinträgen die Rückfrage
       vor dem Löschen — ein Griff weniger, Fehlgriff trotzdem behebbar. */
    zeigeToastMitAktion(text, label, fn, dauer = 9000) {
      let benutzt = false;
      this._setToast({
        text,
        aktion: {
          label,
          fn: async () => {
            if (benutzt) return;
            benutzt = true;
            this.toast = null;
            try { await fn(); } catch { this.zeigeToast("Wiederherstellen fehlgeschlagen"); }
          }
        }
      }, dauer);
    },
    _setToast(t, dauer) {
      clearTimeout(this._toastTimer);
      this.toast = t;
      this._toastTimer = setTimeout(() => { this.toast = null; }, dauer);
    },
    schliesseToast() { clearTimeout(this._toastTimer); this.toast = null; },

    meldeSchreibfehler(status) {
      if (!navigator.onLine)
        this.saveAlert = "Keine Internetverbindung \u2014 deine letzte \u00c4nderung wurde nicht gespeichert.";
      else if (status === 401 || status === 403)
        this.saveAlert = "Sitzung abgelaufen \u2014 deine letzte \u00c4nderung wurde nicht gespeichert. Bitte melde dich neu an.";
      else if (status)
        this.saveAlert = "Der Server hat die \u00c4nderung abgelehnt (Fehler " + status + "). Sie wurde nicht gespeichert.";
      else
        this.saveAlert = "Server nicht erreichbar \u2014 deine letzte \u00c4nderung wurde nicht gespeichert.";
    },
    schliesseSaveAlert() { this.saveAlert = ""; },

    zeigeLader(text = "Lade\u2026") { this.loading = text; },
    schliesseLader() { this.loading = null; },

    /* Die drei Dialogarten geben ein Promise zurück, das die Komponente
       mit _antwort auflöst. So bleibt der Aufruf im Code eine Zeile. */
    frage(opt) { return this._dialog({art: "confirm", confirmLabel: "OK", ...opt}); },
    frageText(opt) { return this._dialog({art: "input", confirmLabel: "OK", ...opt}); },
    frageWahl(opt) { return this._dialog({art: "choice", ...opt}); },
    _dialog(cfg) {
      return new Promise(res => { this.modal = {sub: "", ...cfg, _res: res}; });
    },
    _antwort(wert) {
      const m = this.modal;
      this.modal = null;
      if (m && m._res) m._res(wert);
    }
  }
});
