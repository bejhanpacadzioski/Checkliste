import {defineStore} from "pinia";
import {supabase} from "../lib/supabase.js";
import {pruefePasswort} from "../lib/passwort.js";

/* Serverfehler in Sätze übersetzen, die man auch ohne Fachkenntnis
   versteht. Supabase meldet englische Zeichenketten; die Zuordnung
   geschieht über Teilstrings, weil der Wortlaut sich ändern kann. */
const AUTH_ERRORS = {
  "Invalid login credentials": "E-Mail oder Passwort ist falsch.",
  "Email not confirmed": "Bitte best\u00e4tige zuerst deine E-Mail-Adresse \u2014 schau in dein Postfach.",
  "User already registered": "F\u00fcr diese E-Mail gibt es bereits ein Konto. Melde dich an oder setze dein Passwort zur\u00fcck.",
  "already been registered": "F\u00fcr diese E-Mail gibt es bereits ein Konto. Melde dich an oder setze dein Passwort zur\u00fcck.",
  "Password should be at least": "Das Passwort ist zu kurz.",
  "invalid format": "Diese E-Mail-Adresse ist ung\u00fcltig.",
  "rate limit": "Zu viele Versuche in kurzer Zeit. Bitte versuche es in ein paar Minuten erneut.",
  "you can only request this after": "Bitte warte einen Moment, bevor du es erneut versuchst.",
  "Signups not allowed": "Die Registrierung ist derzeit deaktiviert. Bitte wende dich an den Administrator.",
  "Failed to fetch": "Keine Verbindung zum Server. Pr\u00fcfe deine Internetverbindung."
};

export function authErr(e) {
  const m = e?.message || "Unbekannter Fehler";
  for (const k in AUTH_ERRORS) if (m.includes(k)) return AUTH_ERRORS[k];
  return m;
}

export const useAuth = defineStore("auth", {
  state: () => ({
    user: null,
    profile: null,
    orgId: null,
    isSuper: false,
    isAdmin: false,
    /* Globaler Schalter aus global_flags. Standard false: ist die
       Einstellung noch nicht geladen oder nicht lesbar, bleibt der
       Bereich aus — lieber nicht zeigen als kurz aufblitzen lassen. */
    appReisen: false,
    bereit: false,          // Sitzung einmal geprüft
    modus: "login"          // login | signup | forgot | recovery
  }),
  getters: {
    angemeldet: s => !!s.user,
    anzeigename: s => s.profile?.display_name || s.user?.email || "",
    dark: s => s.profile?.dark_mode === true,
    /* Zwei Ebenen: erst muss die Verwaltung den Bereich überhaupt
       freigeben, dann darf jede Person ihn für sich ausblenden. */
    reisenSichtbar: s => s.appReisen && s.profile?.show_trips !== false,
    /* Standard: ja. Ein fehlender Wert darf nicht dazu führen, dass
       plötzlich niemand mehr etwas teilen kann. */
    nimmtFreigaben: s => s.profile?.accepts_shares !== false
  },
  actions: {
    async pruefeSitzung() {
      supabase.auth.onAuthStateChange(ev => {
        if (ev === "PASSWORD_RECOVERY") { this.user = null; this.modus = "recovery"; }
      });
      const istRecovery = /type=recovery/.test(location.hash) || /type=recovery/.test(location.search);
      if (istRecovery) { this.modus = "recovery"; this.bereit = true; return; }
      const {data} = await supabase.auth.getSession();
      if (data.session) await this.ladeProfil();
      this.bereit = true;
    },

    async ladeProfil() {
      const u = await supabase.auth.getUser();
      this.user = u.data.user;
      if (!this.user) return;
      const p = await supabase.from("profiles").select("*").eq("id", this.user.id).single();
      this.profile = p.data || {};
      this.setzeDark(this.profile.dark_mode === true);
      const [m, e] = await Promise.all([
        supabase.from("organization_members").select("organization_id,role").eq("user_id", this.user.id),
        supabase.from("global_flags").select("value").eq("key", "trips_enabled").maybeSingle()
      ]);
      this.appReisen = e.data?.value === true;
      const rollen = m.data || [];
      this.orgId = rollen[0]?.organization_id ?? null;
      this.isSuper = rollen.some(x => x.role === "super_admin");
      this.isAdmin = rollen.some(x => ["admin", "super_admin"].includes(x.role));
      /* Der frühere Aufruf von claim_my_invites entfällt: Freigaben gehen
         nur noch an Adressen, hinter denen bereits ein Konto steht, also
         gibt es nichts mehr einzulösen. */
    },

    /* Der helle Modus darf beim Start nicht kurz aufblitzen: die Klasse
       setzt ein winziges Skript im <head>, bevor überhaupt gerendert
       wird. Hier wird sie nur noch nachgeführt und gemerkt. */
    setzeDark(v) {
      document.documentElement.classList.toggle("dark", !!v);
      try { localStorage.setItem("dark", v ? "1" : "0"); } catch { /* privater Modus */ }
      if (this.profile) this.profile.dark_mode = !!v;
    },
    async schalteDark() {
      const neu = !document.documentElement.classList.contains("dark");
      this.setzeDark(neu);
      if (this.user) await supabase.from("profiles").update({dark_mode: neu}).eq("id", this.user.id);
    },
    /* Nur die oberste Verwaltung; die Datenbank weist alle anderen ab.
       Gibt zurück, ob es geklappt hat, damit die Oberfläche nicht
       behauptet, etwas sei geschehen, was die Datenbank verworfen hat. */
    async setzeReisenGlobal(v) {
      const r = await supabase.from("global_flags")
        .upsert({key: "trips_enabled", value: v}, {onConflict: "key"})
        .select("value");
      if (r.error || !r.data?.length) return false;
      this.appReisen = v;
      return true;
    },
    /* Bestehende Freigaben bleiben bestehen — die lassen sich einzeln
       beenden. Abgeschaltet wird nur, dass neue dazukommen. */
    async setzeFreigabenAn(v) {
      if (!this.user) return false;
      const r = await supabase.from("profiles")
        .update({accepts_shares: v}).eq("id", this.user.id).select("accepts_shares");
      if (r.error || !r.data?.length) return false;
      if (this.profile) this.profile.accepts_shares = v;
      return true;
    },
    async setzeReisen(v) {
      if (this.profile) this.profile.show_trips = v;
      if (this.user) await supabase.from("profiles").update({show_trips: v}).eq("id", this.user.id);
    },
    /* Das Onboarding wird einmal pro Konto gezeigt. Der Zeitpunkt wird
       im Profil vermerkt, damit es auf jedem Gerät verschwindet und
       nicht nur in diesem Browser. */
    async onboardingFertig() {
      const ts = new Date().toISOString();
      if (this.profile) this.profile.onboarded_at = ts;
      await supabase.from("profiles").update({onboarded_at: ts}).eq("id", this.user.id);
    },

    async setzeName(name) {
      if (!name || !this.user) return;
      if (this.profile) this.profile.display_name = name;
      await supabase.from("profiles").update({display_name: name}).eq("id", this.user.id);
    },

    async login(email, pw) {
      if (!email || !pw) return "Bitte E-Mail und Passwort eingeben.";
      const {error} = await supabase.auth.signInWithPassword({email, password: pw});
      if (error) return authErr(error);
      await this.ladeProfil();
      return null;
    },

    async signup(name, email, pw, pw2) {
      if (!name) return "Bitte gib deinen Namen ein.";
      if (!email) return "Bitte gib deine E-Mail-Adresse ein.";
      const schwach = pruefePasswort(pw);
      if (schwach) return schwach;
      if (pw !== pw2) return "Die Passw\u00f6rter stimmen nicht \u00fcberein.";
      const {data, error} = await supabase.auth.signUp({
        email, password: pw,
        options: {data: {display_name: name}, emailRedirectTo: location.origin + location.pathname}
      });
      if (error) return authErr(error);
      if (data.session) { await this.ladeProfil(); return null; }
      this.modus = "login";
      return {hinweis: "Fast geschafft \u2014 wir haben dir eine Best\u00e4tigungs-E-Mail geschickt. Best\u00e4tige deine Adresse und melde dich dann an."};
    },

    async forgot(email) {
      if (!email) return "Bitte gib deine E-Mail-Adresse ein.";
      const {error} = await supabase.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname});
      if (error) return authErr(error);
      return {hinweis: "Wenn zu dieser Adresse ein Konto existiert, ist ein Link zum Zur\u00fccksetzen unterwegs."};
    },

    async recovery(pw, pw2) {
      const schwach = pruefePasswort(pw);
      if (schwach) return schwach;
      if (pw !== pw2) return "Die Passw\u00f6rter stimmen nicht \u00fcberein.";
      const {error} = await supabase.auth.updateUser({password: pw});
      if (error) return authErr(error);
      history.replaceState(null, "", location.pathname);
      await this.ladeProfil();
      return null;
    },

    /* Anmeldung über Google.

       Der Browser verlässt dabei die Seite und kommt mit den Daten im
       Adressteil zurück; supabase-js liest sie beim Start aus. Darum
       gibt es hier nichts abzuwarten — nur einen Fehler zu melden,
       falls die Weiterleitung gar nicht erst zustande kommt.

       redirectTo muss in Supabase unter Authentication → URL
       Configuration als erlaubte Adresse eingetragen sein, sonst
       landet die Person nach der Anmeldung auf der Startadresse des
       Projekts statt wieder in der App. */
    async mitGoogle() {
      const {error} = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + location.pathname,
          queryParams: {prompt: "select_account"}
        }
      });
      return error ? authErr(error) : null;
    },

    async logout() {
      await supabase.auth.signOut();
      this.user = null; this.profile = null; this.orgId = null;
      this.isSuper = false; this.isAdmin = false; this.modus = "login";
    }
  }
});
