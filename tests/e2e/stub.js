/* Eine gebündelte App lässt sich nicht mehr über window.supabase stubben
   wie die frühere Einzeldatei. Stattdessen wird hier die Netzwerkebene
   bedient: die Sitzung liegt vorab im localStorage, die REST-Aufrufe
   beantwortet eine kleine Tabellenattrappe. Das ist näher am Echtbetrieb
   als der alte Weg, weil der echte Supabase-Client mitläuft. */
export const PROJEKT = "hcxqhyswdaycfnxivhnm";
export const BASIS = "https://" + PROJEKT + ".supabase.co";

export const NUTZER = {
  id: "u1", email: "test@beispiel.ch", aud: "authenticated", role: "authenticated",
  app_metadata: {}, user_metadata: {display_name: "Test Person"}
};

export function standardDaten() {
  return {
    profiles: [
      {id: "u1", display_name: "Test Person", email: "test@beispiel.ch", dark_mode: false, show_trips: true, onboarded_at: "2026-01-01"},
      {id: "u2", display_name: "Andrea Muster", email: "andrea@beispiel.ch", dark_mode: false, show_trips: true}
    ],
    organization_members: [
      {user_id: "u1", organization_id: "o1", role: "super_admin"},
      {user_id: "u2", organization_id: "o1", role: "user"}
    ],
    checklists: [
      {id: "c1", title: "Päckliste Südtirol", description: "Zwei Wochen Wandern", owner_id: "u1",
       organization_id: "o1", archived: false, deleted_at: null, created_at: "2026-12-01T10:00:00Z"},
      {id: "c2", title: "Wocheneinkauf", description: "", owner_id: "u1",
       organization_id: "o1", archived: false, deleted_at: null, created_at: "2026-12-10T10:00:00Z"}
    ],
    checklist_categories: [
      {id: "k1", checklist_id: "c1", title: "Kleidung", sort_order: 10},
      {id: "k2", checklist_id: "c1", title: "Technik", sort_order: 20}
    ],
    checklist_items: [
      {id: "i1", category_id: "k1", checklist_id: null, title: "Wanderschuhe", is_checked: true, sort_order: 10},
      {id: "i2", category_id: "k1", checklist_id: null, title: "Regenjacke", is_checked: false, sort_order: 20},
      {id: "i3", category_id: "k2", checklist_id: null, title: "Ladekabel", is_checked: false, sort_order: 10},
      {id: "i4", category_id: null, checklist_id: "c1", title: "Reisepass", is_checked: false, sort_order: 5}
    ],
    checklist_shares: [],
    templates: [{id: "t1", title: "Camping", description: "Grundausstattung", icon: "⛺",
                 is_global: true, owner_id: null, deleted_at: null}],
    template_categories: [], template_items: [], trips: [], trip_items: []
  };
}

/* PostgREST-Filter aus der Anfrage-URL nachbilden: ?id=eq.c1&order=... */
function passt(zeile, params) {
  for (const [feld, roh] of params) {
    if (["select", "order", "limit", "offset", "on_conflict"].includes(feld)) continue;
    const [op, ...rest] = String(roh).split(".");
    const wert = rest.join(".");
    const v = zeile[feld];
    if (op === "eq" && String(v) !== wert) return false;
    if (op === "neq" && String(v) === wert) return false;
    if (op === "is" && !(wert === "null" ? (v === null || v === undefined) : String(v) === wert)) return false;
    if (op === "in") {
      const liste = wert.replace(/^\(|\)$/g, "").split(",").map(x => x.replace(/^"|"$/g, ""));
      if (!liste.includes(String(v))) return false;
    }
    if (op === "ilike") {
      const muster = wert.replace(/^\*|\*$/g, "").replace(/%/g, "");
      if (!String(v ?? "").toLowerCase().includes(muster.toLowerCase())) return false;
    }
  }
  return true;
}

export async function stubbe(page, daten = standardDaten(), opts = {}) {
  page.__db = daten;
  page.__calls = [];

  await page.addInitScript(({basis, projekt, nutzer}) => {
    const token = {
      access_token: "test-token", token_type: "bearer", expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: "test-refresh", user: nutzer
    };
    try { localStorage.setItem("sb-" + projekt + "-auth-token", JSON.stringify(token)); } catch (e) {}
    /* Der Service Worker würde jede Anfrage selbst noch einmal abschicken
       und damit an Playwrights Abfangmechanismus vorbei ins echte Netz
       gehen. Im Test bleibt er deshalb aus. */
    try {
      Object.defineProperty(navigator, "serviceWorker", {
        get: () => ({register: () => Promise.resolve(), ready: new Promise(() => {})})
      });
    } catch (e) {}
    void basis;
  }, {basis: BASIS, projekt: PROJEKT, nutzer: NUTZER});

  await page.route(BASIS + "/**", async route => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    page.__calls.push({method, pfad: url.pathname, suche: url.search, body: req.postDataJSON?.() ?? null});

    /* Bei fremder Herkunft gibt der Browser nur Standardheader an das
       Skript weiter. Die Zählung steckt in content-range, den das echte
       Supabase per Access-Control-Expose-Headers freigibt — ohne diese
       Zeile liest supabase-js hier immer null. */
    const CORS = {
      "access-control-allow-origin": "*",
      "access-control-expose-headers": "content-range, content-length"
    };
    const json = (data, status = 200, extra = {}) =>
      route.fulfill({status, headers: {...CORS, "content-type": "application/json", ...extra},
        body: JSON.stringify(data)});

    if (opts.fehlerFuer && opts.fehlerFuer(method, url.pathname)) {
      return json({message: "Testfehler"}, 500);
    }

    if (url.pathname.startsWith("/auth/v1/user")) return json(nutzerAntwort());
    if (url.pathname.startsWith("/auth/v1/token")) return json({...{access_token: "t", refresh_token: "r", expires_in: 3600}, user: nutzerAntwort()});
    if (url.pathname.startsWith("/auth/v1/logout")) return route.fulfill({status: 204, headers: CORS, body: ""});

    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const name = url.pathname.split("/rest/v1/rpc/")[1];
      const body = req.postDataJSON?.() || {};
      if (name === "lookup_profile_by_email") {
        const p = daten.profiles.find(x => (x.email || "").toLowerCase() === String(body.p_email || "").toLowerCase());
        return json(p ? [{id: p.id, display_name: p.display_name, email: p.email}] : []);
      }
      return json([]);
    }

    const tabelle = url.pathname.replace("/rest/v1/", "").split("?")[0];
    const rows = daten[tabelle];
    if (!rows) return json([]);
    const params = [...url.searchParams.entries()];

    const einzeln = (req.headers()["accept"] || "").includes("vnd.pgrst.object+json");

    // supabase-js schickt für {count:"exact", head:true} eine HEAD-Anfrage.
    if (method === "GET" || method === "HEAD") {
      const treffer = rows.filter(r => passt(r, params));
      // .single() verlangt genau einen Satz und ein Objekt statt eines Arrays
      if (einzeln) {
        return treffer.length === 1
          ? json(treffer[0])
          : json({message: "JSON object requested, multiple (or no) rows returned"}, 406);
      }
      if (method === "HEAD" || (req.headers()["prefer"] || "").includes("count=exact")) {
        return route.fulfill({
          status: 200,
          headers: {...CORS, "content-type": "application/json",
            "content-range": "0-" + Math.max(0, treffer.length - 1) + "/" + treffer.length},
          body: method === "HEAD" ? "" : JSON.stringify(treffer)});
      }
      return json(treffer);
    }
    if (method === "POST") {
      const neu = req.postDataJSON();
      const liste = Array.isArray(neu) ? neu : [neu];
      const angelegt = liste.map((r, i) => ({id: "neu" + (rows.length + i), ...r}));
      angelegt.forEach(r => rows.push(r));
      return einzeln ? json(angelegt[0], 201) : json(angelegt, 201);
    }
    if (method === "PATCH") {
      const patch = req.postDataJSON();
      const treffer = rows.filter(r => passt(r, params));
      treffer.forEach(r => Object.assign(r, patch));
      return json(treffer);
    }
    if (method === "DELETE") {
      const bleibt = rows.filter(r => !passt(r, params));
      daten[tabelle] = bleibt;
      rows.length = 0; bleibt.forEach(r => rows.push(r));
      return json([]);
    }
    return json([]);
  });

  function nutzerAntwort() { return NUTZER; }
}
