import {createClient} from "@supabase/supabase-js";

export const SB_URL = "https://hcxqhyswdaycfnxivhnm.supabase.co";
export const SB_KEY = "sb_publishable_WwSZT4nIB1hRbDhxF2uZpg_bxnq2BM2";

/* Der Schreibwächter meldet jedes fehlgeschlagene Speichern. Er sitzt
   bewusst hier, an der fetch-Funktion des Clients, und nicht an den rund
   achtzig Aufrufstellen: so ist auch abgedeckt, was später dazukommt.

   Damit diese Schicht nichts von der Oberfläche wissen muss, meldet sie
   über eine eingehängte Funktion statt über einen Store-Import. Das hält
   sie ohne Vue testbar. */
let melde = () => {};
export function onWriteFailure(fn) { melde = fn; }

const SCHREIBEND = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export function guardedFetch(input, init) {
  let method = "GET", url = "";
  try {
    method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    url = String((input && input.url) || input || "");
  } catch { /* unlesbare Anfrage: dann eben ungeprüft durchlassen */ }

  const schreibend = SCHREIBEND.has(method) && url.indexOf("/rest/v1/") >= 0;
  const p = fetch(input, init);
  if (!schreibend) return p;

  return p.then(res => {
    // 409 bedeutet "gibt es schon" und wird an den Aufrufstellen bewusst behandelt
    if (res && !res.ok && res.status !== 409) melde(res.status);
    return res;
  }, err => {
    melde(null);
    throw err;
  });
}

export const supabase = createClient(SB_URL, SB_KEY, {
  auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true},
  global: {fetch: guardedFetch}
});
