-- ============================================================
-- 005: Checklisten sind privat — auch vor Administratoren
--      Teilen nur an bestehende Konten
--
-- Ausgangslage
--   can_read_checklist und can_edit_checklist endeten mit
--   "or public.is_admin()". Wer Admin oder Super-Admin war, konnte
--   damit jede Checkliste jeder Person lesen, ändern und löschen —
--   die Oberfläche bot das sogar aktiv an ("Alle Checklisten").
--
--   Für eine App, die verkauft werden soll, ist das die falsche
--   Voreinstellung. Wer eine Päckliste anlegt, rechnet nicht damit,
--   dass der Betreiber mitliest. Die Rolle "Admin" verwaltet ab hier
--   Personen und Rollen, nicht deren Inhalte.
--
--   Ausserdem entfallen die Einladungen: bisher liess sich eine
--   beliebige E-Mail-Adresse mit einer Checkliste verknüpfen, bevor
--   ihr Inhaber überhaupt ein Konto hatte und zustimmen konnte.
--
-- Idempotent: mehrfaches Ausführen ändert nichts.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Checklisten: Besitzer und ausdrücklich Freigegebene, sonst niemand
-- ------------------------------------------------------------
create or replace function public.can_read_checklist(p_checklist uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select p_checklist is not null and (
    exists(select 1 from public.checklists c where c.id = p_checklist and c.owner_id = auth.uid())
    or exists(select 1 from public.checklist_shares s
              where s.checklist_id = p_checklist and s.shared_with = auth.uid())
  );
$$;

create or replace function public.can_edit_checklist(p_checklist uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select p_checklist is not null and (
    exists(select 1 from public.checklists c where c.id = p_checklist and c.owner_id = auth.uid())
    or exists(select 1 from public.checklist_shares s
              where s.checklist_id = p_checklist and s.shared_with = auth.uid() and s.permission = 'edit')
  );
$$;

-- Die drei Policies, die is_admin() noch direkt nannten
drop policy if exists checklists_insert on public.checklists;
create policy checklists_insert on public.checklists for insert with check (
  owner_id = auth.uid()
);

drop policy if exists checklists_delete on public.checklists;
create policy checklists_delete on public.checklists for delete using (
  owner_id = auth.uid()
);

-- ------------------------------------------------------------
-- 2. Einladungen abschaffen
--    Die Tabelle wird samt Policies entfernt; offene Einladungen
--    waren nie angenommene Freigaben und gehen daher nicht verloren.
-- ------------------------------------------------------------
drop function if exists public.claim_my_invites();
drop table if exists public.checklist_invites cascade;

-- ------------------------------------------------------------
-- 3. Profil-Suche: nur auf genaue Adresse, kein Verzeichnis
--    Die Funktion war schon vorher auf Gleichheit beschränkt; hier
--    wird zusätzlich sichergestellt, dass sie nur Angemeldeten
--    antwortet und nie mehr als einen Treffer liefert.
-- ------------------------------------------------------------
create or replace function public.lookup_profile_by_email(p_email text)
returns table(id uuid, display_name text, email text)
language sql security definer stable set search_path = public as $$
  select p.id, p.display_name, p.email
  from public.profiles p
  where auth.uid() is not null
    and lower(p.email) = lower(trim(p_email))
  limit 1;
$$;

-- ------------------------------------------------------------
-- 4. Ausgeloggte brauchen keine dieser Funktionen
--    Der Sicherheitsberater von Supabase hatte angemerkt, dass die
--    SECURITY-DEFINER-Funktionen über /rest/v1/rpc/… auch für anon
--    aufrufbar sind. Sie prüfen zwar intern auf auth.uid(), aber
--    erreichbar müssen sie für Ausgeloggte gar nicht sein.
-- ------------------------------------------------------------
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
  loop
    execute format('revoke all on function %s from anon, public', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 5. Nachweis: diese Abfragen müssen nach der Migration true liefern
-- ------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'can_read_checklist'
               and pg_get_functiondef(p.oid) like '%is_admin%') then
    raise exception 'can_read_checklist nennt weiterhin is_admin()';
  end if;
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'checklist_invites') then
    raise exception 'checklist_invites existiert weiterhin';
  end if;
end $$;
