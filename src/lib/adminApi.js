/* Konten anlegen, sperren, löschen und Passwörter setzen.

   Das geht nur über Edge Functions: diese Eingriffe brauchen den
   Service-Role-Schlüssel von Supabase, und der darf den Server nie
   verlassen. Die Funktionen prüfen dort selbst, ob der Aufrufer
   Administrator ist. */
import {supabase, SB_URL} from "./supabase.js";

async function ruf(funktion, koerper) {
  const sitz = await supabase.auth.getSession();
  const token = sitz.data?.session?.access_token;
  if (!token) return {fehler: "Nicht angemeldet — bitte neu anmelden."};

  let res, json = {};
  try {
    res = await fetch(SB_URL + "/functions/v1/" + funktion, {
      method: "POST",
      headers: {"Content-Type": "application/json", Authorization: "Bearer " + token},
      body: JSON.stringify(koerper)
    });
    json = await res.json().catch(() => ({}));
  } catch (e) {
    return {fehler: "Netzwerkfehler: " + e.message};
  }
  if (!res.ok || json.error) return {fehler: json.error || "Fehlgeschlagen (" + res.status + ")"};
  return {daten: json};
}

export const legeKontoAn = ({email, passwort, name, orgId, rolle}) =>
  ruf("create-user", {
    email, password: passwort, display_name: name,
    organization_id: orgId, role: rolle
  });

export const loescheKonto = (userId, orgId) =>
  ruf("delete-user", {user_id: userId, organization_id: orgId});

/* ban: true sperrt die Anmeldung, false hebt die Sperre auf. */
export const setzeSperre = (userId, gesperrt) =>
  ruf("set-user-password", {user_id: userId, ban: gesperrt});

export const setzePasswort = (userId, passwort) =>
  ruf("set-user-password", {user_id: userId, password: passwort});
