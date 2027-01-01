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
    /* Der globale Schalter aus 009. In den Tests an, damit die
       bestehenden Prüfungen den Bereich Reisen weiterhin erreichen;
       rechte/bereiche schalten ihn gezielt aus. */
    global_flags: [
      {key: "trips_enabled", value: true, updated_at: "2026-12-01T10:00:00Z", updated_by: "u1"}
    ],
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
       organization_id: "o1", archived: false, deleted_at: null, created_at: "2026-12-10T10:00:00Z"},
      // Von Andrea geteilt: einmal nur zum Lesen, einmal mit vollem Zugriff
      {id: "c3", title: "Andreas Vorrat", description: "Nur zum Ansehen", owner_id: "u2",
       organization_id: "o1", archived: false, deleted_at: null, created_at: "2026-12-11T10:00:00Z"},
      {id: "c4", title: "Gemeinsame Planung", description: "", owner_id: "u2",
       organization_id: "o1", archived: false, deleted_at: null, created_at: "2026-12-12T10:00:00Z"}
    ],
    checklist_categories: [
      {id: "k1", checklist_id: "c1", title: "Kleidung", sort_order: 10},
      {id: "k2", checklist_id: "c1", title: "Technik", sort_order: 20}
    ],
    checklist_items: [
      {id: "i1", category_id: "k1", checklist_id: null, title: "Wanderschuhe", is_checked: true, sort_order: 10},
      {id: "i2", category_id: "k1", checklist_id: null, title: "Regenjacke", is_checked: false, sort_order: 20},
      {id: "i3", category_id: "k2", checklist_id: null, title: "Ladekabel", is_checked: false, sort_order: 10},
      {id: "i4", category_id: null, checklist_id: "c1", title: "Reisepass", is_checked: false, sort_order: 5},
      {id: "i5", category_id: null, checklist_id: "c3", title: "Mehl", is_checked: false, sort_order: 10},
      {id: "i6", category_id: null, checklist_id: "c4", title: "Termin suchen", is_checked: false, sort_order: 10}
    ],
    /* Eine Liste, die uns jemand nur zum Lesen gegeben hat, und eine
       mit vollem Zugriff — damit die Rechte pruefbar werden. */
    checklist_shares: [
      {id: "s1", checklist_id: "c3", shared_with: "u1", created_by: "u2", permission: "read"},
      {id: "s2", checklist_id: "c4", shared_with: "u1", created_by: "u2", permission: "full"}
    ],
    templates: [
      {id: "t1", title: "Camping", description: "Grundausstattung", icon: "⛺",
       is_global: true, owner_id: null, deleted_at: null},
      {id: "t2", title: "Wochenende", description: "Kurztrip", icon: "🧳",
       is_global: false, owner_id: "u1", organization_id: "o1", deleted_at: null}
    ],
    template_categories: [{id: "tk1", template_id: "t2", title: "Kleidung", sort_order: 10}],
    template_items: [{id: "ti1", category_id: "tk1", title: "Zahnbürste", sort_order: 10}],
    trips: [{id: "r1", title: "Südtirol im Mai", description: "", destination: "Meran",
             owner_id: "u1", organization_id: "o1", deleted_at: null,
             created_at: "2026-11-01T10:00:00Z"}],
    trip_items: [
      {id: "p1", trip_id: "r1", category: "accommodation", name: "Hotel Adler", provider: "Booking",
       price: 820, currency: "CHF", persons: 2, status: "open", sort_order: 10,
       booking_deadline: null, date_from: null, date_to: null, url: null, notes: null},
      {id: "p2", trip_id: "r1", category: "flight_out", name: "Zürich → Bozen", provider: "Swiss",
       price: 180, currency: "CHF", persons: 2, status: "booked", sort_order: 10,
       booking_deadline: null, date_from: null, date_to: null, url: null, notes: null}
    ],
    trip_item_ratings: []
  };
}

/* PostgREST-Filter aus der Anfrage-URL nachbilden: ?id=eq.c1&order=... */
function passt(zeile, params) {
  for (const [feld, roh] of params) {
    if (["select", "order", "limit", "offset", "on_conflict"].includes(feld)) continue;
    let [op, ...rest] = String(roh).split(".");
    // "not.is.null" und "not.eq.x": das führende not kehrt die Bedingung um
    let verneint = false;
    if (op === "not") { verneint = true; op = rest.shift(); }
    const wert = rest.join(".");
    const v = zeile[feld];
    if (verneint) {
      const trifft =
        op === "is" ? (wert === "null" ? (v === null || v === undefined) : String(v) === wert)
      : op === "eq" ? String(v) === wert
      : false;
      if (trifft) return false;
      continue;
    }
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

  await page.addInitScript(({basis, projekt, nutzer, abgemeldet}) => {
    // abgemeldet: kein Token hinterlegen, damit die Anmeldemaske kommt
    if (!abgemeldet) {
      const token = {
        access_token: "test-token", token_type: "bearer", expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "test-refresh", user: nutzer
      };
      try { localStorage.setItem("sb-" + projekt + "-auth-token", JSON.stringify(token)); } catch (e) {}
    }
    /* Der Service Worker würde jede Anfrage selbst noch einmal abschicken
       und damit an Playwrights Abfangmechanismus vorbei ins echte Netz
       gehen. Im Test bleibt er deshalb aus. */
    try {
      Object.defineProperty(navigator, "serviceWorker", {
        get: () => ({register: () => Promise.resolve(), ready: new Promise(() => {})})
      });
    } catch (e) {}
    void basis;
  }, {basis: BASIS, projekt: PROJEKT, nutzer: NUTZER, abgemeldet: !!opts.abgemeldet});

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

    if (url.pathname.startsWith("/auth/v1/user")) {
      if (opts.abgemeldet) return json({message: "Invalid token"}, 401);
      return json(nutzerAntwort());
    }
    if (url.pathname.startsWith("/auth/v1/token")) return json({...{access_token: "t", refresh_token: "r", expires_in: 3600}, user: nutzerAntwort()});
    if (url.pathname.startsWith("/auth/v1/logout")) return route.fulfill({status: 204, headers: CORS, body: ""});

    /* Edge Functions. Was sie serverseitig tun, wird hier so weit
       nachgebildet, wie die Oberfläche es sieht. */
    if (url.pathname.startsWith("/functions/v1/")) {
      const name = url.pathname.split("/functions/v1/")[1];
      const k = req.postDataJSON() || {};
      if (name === "create-user") {
        if (daten.profiles.some(p => p.email.toLowerCase() === String(k.email).toLowerCase()))
          return json({error: "Diese E-Mail-Adresse wird bereits verwendet."}, 400);
        const id = "u" + (daten.profiles.length + 1);
        daten.profiles.push({id, display_name: k.display_name, email: k.email, is_disabled: false});
        daten.organization_members.push({user_id: id, organization_id: k.organization_id, role: k.role});
        return json({user_id: id});
      }
      if (name === "delete-user") {
        daten.profiles = daten.profiles.filter(p => p.id !== k.user_id);
        daten.organization_members = daten.organization_members.filter(m => m.user_id !== k.user_id);
        return json({ok: true});
      }
      if (name === "set-user-password") {
        if ("ban" in k) {
          const p = daten.profiles.find(x => x.id === k.user_id);
          if (p) p.is_disabled = !!k.ban;
        }
        return json({ok: true});
      }
      if (name === "import-checklist") {
        const koerper = req.postDataJSON?.() || {};
        /* Der Text „nichts“ führt zum leeren Ergebnis. Damit lässt sich
           prüfen, dass ein leerer Import auch als solcher erscheint —
           der Fehler, wegen dessen der PDF-Import „nicht funktioniert“
           aussah. */
        if (String(koerper.text || "").trim() === "nichts") {
          return json({
            data: {title: "Ohne Einträge", categories: [], uncategorized: []},
            meta: {quelle: "text", anzahl: 0, abgeschnitten: false,
                   hinweis: "Das Dokument enthält Fliesstext ohne Listenstruktur."}
          });
        }
        return json({
          data: {
            title: "Packliste Island",
            categories: [{title: "Kleidung", items: ["Regenhose", "Wollsocken"]}],
            uncategorized: ["Reisepass"]
          },
          meta: {quelle: koerper.pdf ? "pdf" : koerper.url ? "url" : "text",
                 anzahl: 3, abgeschnitten: false, hinweis: null}
        });
      }
      return json({error: "Unbekannte Funktion"}, 404);
    }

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
      // upsert: supabase-js hängt ?on_conflict=a,b an und setzt den
      // Prefer-Header. Vorhandene Zeile ändern statt eine zweite anlegen.
      const konflikt = (url.searchParams.get("on_conflict") || "").split(",").filter(Boolean);
      const angelegt = liste.map((r, i) => {
        if (konflikt.length) {
          const treffer = rows.find(z => konflikt.every(f => z[f] === r[f]));
          if (treffer) { Object.assign(treffer, r); return treffer; }
        }
        const z = {id: "neu" + (rows.length + i), ...r};
        rows.push(z);
        return z;
      });
      return einzeln ? json(angelegt[0], 201) : json(angelegt, 201);
    }
    if (method === "PATCH") {
      const patch = req.postDataJSON();
      const treffer = rows.filter(r => passt(r, params));
      treffer.forEach(r => Object.assign(r, patch));
      return json(treffer);
    }
    if (method === "DELETE") {
      /* PostgREST gibt mit Prefer: return=representation die gelöschten
         Zeilen zurück — darauf stützt sich der Code, um zu erkennen, ob
         überhaupt etwas gelöscht wurde. Ein leeres Array hier liesse
         jedes erfolgreiche Löschen wie eine Abweisung aussehen. */
      const weg = rows.filter(r => passt(r, params));
      const bleibt = rows.filter(r => !passt(r, params));
      daten[tabelle] = bleibt;
      rows.length = 0; bleibt.forEach(r => rows.push(r));
      return json(weg);
    }
    return json([]);
  });

  function nutzerAntwort() { return NUTZER; }
}
