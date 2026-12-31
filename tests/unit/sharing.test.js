import {describe, it, expect, beforeEach, vi} from "vitest";
import {setActivePinia, createPinia} from "pinia";

/* Die Datenbankschicht wird ersetzt, damit die Regel allein geprüft
   wird und nicht das Netz. */
const db = {profile: [], shares: [], eingefuegt: []};

vi.mock("../../src/lib/supabase.js", () => ({
  supabase: {
    rpc: async (name, args) => {
      if (name !== "lookup_profile_by_email") return {data: [], error: null};
      const t = db.profile.find(p => p.email.toLowerCase() === String(args.p_email).toLowerCase());
      return {data: t ? [t] : [], error: null};
    },
    from: () => ({
      select: () => ({
        eq: async () => ({data: db.shares, error: null}),
        in: async () => ({data: db.profile, error: null})
      }),
      insert: async r => { db.eingefuegt.push(r); return {error: null}; },
      update: () => ({eq: async () => ({error: null})}),
      delete: () => ({eq: async () => ({error: null})})
    })
  },
  onWriteFailure: () => {}
}));

const {useSharing} = await import("../../src/stores/sharing.js");
const {useAuth} = await import("../../src/stores/auth.js");

describe("Teilen", () => {
  let sharing;
  beforeEach(async () => {
    setActivePinia(createPinia());
    db.profile = [{id: "u2", display_name: "Andrea", email: "andrea@beispiel.ch"}];
    db.shares = [];
    db.eingefuegt = [];
    useAuth().user = {id: "u1", email: "ich@beispiel.ch"};
    sharing = useSharing();
    sharing.offenFuer = "c1";
  });

  it("legt eine Freigabe an, wenn die Adresse ein Konto hat", async () => {
    const fehler = await sharing.teile("andrea@beispiel.ch", "read");
    expect(fehler).toBeNull();
    expect(db.eingefuegt).toHaveLength(1);
    expect(db.eingefuegt[0]).toMatchObject({checklist_id: "c1", shared_with: "u2", permission: "read"});
  });

  /* Der Kern der neuen Regel: ohne Konto keine Freigabe. Früher wurde
     hier still eine Einladung hinterlegt — eine fremde Adresse liess
     sich also mit Inhalten verknüpfen, ohne dass ihr Inhaber zustimmte. */
  it("teilt NICHT an Adressen ohne Konto und sagt das deutlich", async () => {
    const fehler = await sharing.teile("niemand@beispiel.ch", "read");
    expect(fehler).toMatch(/kein Konto/);
    expect(fehler).toMatch(/registriert/);
    expect(db.eingefuegt).toHaveLength(0);
  });

  it("weist ungültige Adressen ab, bevor der Server gefragt wird", async () => {
    expect(await sharing.teile("keine-adresse", "read")).toMatch(/nicht gültig/);
    expect(await sharing.teile("", "read")).toMatch(/eingeben/);
    expect(db.eingefuegt).toHaveLength(0);
  });

  it("verhindert das Teilen mit sich selbst", async () => {
    expect(await sharing.teile("ICH@beispiel.ch", "read")).toMatch(/mit dir selbst/);
    expect(db.eingefuegt).toHaveLength(0);
  });

  it("teilt nicht zweimal an dieselbe Person", async () => {
    sharing.freigaben = [{id: "s1", shared_with: "u2", permission: "read"}];
    expect(await sharing.teile("andrea@beispiel.ch", "edit")).toMatch(/bereits geteilt/);
    expect(db.eingefuegt).toHaveLength(0);
  });

  it("ignoriert Gross- und Kleinschreibung sowie Leerzeichen", async () => {
    expect(await sharing.teile("  ANDREA@Beispiel.CH  ", "edit")).toBeNull();
    expect(db.eingefuegt[0].permission).toBe("edit");
  });
});
