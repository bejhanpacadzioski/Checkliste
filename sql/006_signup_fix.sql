-- ============================================================
-- 006: handle_new_user ohne checklist_invites, und mit Namen
--      aus Anmeldungen über Google
-- ============================================================
--
-- Warum nötig:
--   005 hat die Tabelle checklist_invites entfernt. "drop table
--   cascade" fasst aber den Rumpf einer plpgsql-Funktion nicht an —
--   PostgreSQL löst Tabellennamen dort erst beim Ausführen auf. Die
--   Funktion zeigte danach weiter auf eine Tabelle, die es nicht mehr
--   gibt, und der Trigger on_auth_user_created brach bei jeder
--   Neuregistrierung ab. Dieser Fehler gehört zu 005 und wird hier
--   behoben.
--
-- Zusätzlich:
--   Bei einer Anmeldung über Google heisst der Name in den Metadaten
--   nicht display_name, sondern full_name oder name. Ohne diese
--   Ergänzung bekämen Google-Konten den Teil vor dem @ als
--   Anzeigenamen.
--
-- Idempotent: mehrfaches Anwenden ändert nichts.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org  uuid;
  v_name text;
begin
  -- display_name: eigene Registrierung.
  -- full_name / name: so liefert es Google.
  -- Zuletzt der Teil vor dem @, damit nie ein leerer Name entsteht.
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles(id, email, display_name)
  values (new.id, new.email, v_name)
  on conflict (id) do update set email = excluded.email;

  insert into public.organizations(name) values (v_name) returning id into v_org;

  insert into public.organization_members(user_id, organization_id, role)
  values (new.id, v_org, 'user')
  on conflict (user_id, organization_id) do nothing;

  -- Kein Einladungsblock mehr: Freigaben gibt es nur noch an Konten,
  -- die bereits bestehen. Siehe 005_privacy.sql.

  return new;
end $$;

revoke all on function public.handle_new_user() from anon, public;

-- Prüfung: die Funktion darf keine entfernte Tabelle mehr nennen.
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'handle_new_user'
      and pg_get_functiondef(p.oid) like '%checklist_invites%'
  ) then
    raise exception 'handle_new_user nennt weiterhin checklist_invites';
  end if;

  if not exists (
    select 1 from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth' and c.relname = 'users' and t.tgname = 'on_auth_user_created'
  ) then
    raise exception 'Trigger on_auth_user_created fehlt';
  end if;
end $$;
