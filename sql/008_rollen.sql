-- ============================================================
-- 008: Drei Rollen beim Teilen
-- ============================================================
--
--   read  — ansehen
--   edit  — Einträge abhaken, hinzufügen, umbenennen
--   full  — zusätzlich: löschen, archivieren und weitergeben
--
-- Bisher konnte nur die Besitzerin oder der Besitzer teilen und
-- löschen. Die App bot den Teilen-Knopf aber auch Empfängern an, und
-- die Datenbank wies den Versuch dann ab — ein Knopf, der nicht
-- funktioniert.
--
-- Idempotent: mehrfaches Anwenden ändert nichts.

-- 1) Der neue Wert muss erlaubt sein
alter table public.checklist_shares
  drop constraint if exists checklist_shares_permission_check;
alter table public.checklist_shares
  add constraint checklist_shares_permission_check
  check (permission = any (array['read'::text, 'edit'::text, 'full'::text]));

-- 2) Wer bearbeiten darf: edit UND full
create or replace function public.can_edit_checklist(p_checklist uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_checklist is not null and (
    exists(select 1 from public.checklists c
           where c.id = p_checklist and c.owner_id = auth.uid())
    or exists(select 1 from public.checklist_shares s
              where s.checklist_id = p_checklist and s.shared_with = auth.uid()
                and s.permission in ('edit', 'full'))
  );
$$;

-- 3) Neu: wer über die Liste selbst bestimmt — löschen und weitergeben
--
-- Achtung: Unter diesem Namen gab es bereits eine Funktion mit ganz
-- anderer Bedeutung — "Besitzer ODER Admin":
--
--   can_manage_checklist(cl uuid)
--     → owner_id = auth.uid() or is_super_admin() or is_org_admin(...)
--
-- Seit 005 Admins den Blick in fremde Checklisten entzogen wurde, ist
-- sie verwaist: geprüft gegen alle Regeln, alle übrigen Funktionen und
-- den gesamten App-Quellcode — kein einziger Treffer. Sie wird daher
-- entfernt und durch die Freigabe-Bedeutung ersetzt. Der Parametername
-- ändert sich, deshalb reicht CREATE OR REPLACE nicht.
drop function if exists public.can_manage_checklist(uuid);

create or replace function public.can_manage_checklist(p_checklist uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_checklist is not null and (
    exists(select 1 from public.checklists c
           where c.id = p_checklist and c.owner_id = auth.uid())
    or exists(select 1 from public.checklist_shares s
              where s.checklist_id = p_checklist and s.shared_with = auth.uid()
                and s.permission = 'full')
  );
$$;

revoke all on function public.can_manage_checklist(uuid) from anon, public;
grant execute on function public.can_manage_checklist(uuid) to authenticated;

-- 4) Freigaben verwalten darf, wer volle Rechte hat
drop policy if exists cl_shares_owner on public.checklist_shares;
drop policy if exists cl_shares_manage on public.checklist_shares;
create policy cl_shares_manage on public.checklist_shares
  for all
  using (public.can_manage_checklist(checklist_id))
  with check (public.can_manage_checklist(checklist_id));

-- 5) Endgültig löschen darf, wer volle Rechte hat
drop policy if exists checklists_delete on public.checklists;
create policy checklists_delete on public.checklists
  for delete
  using (owner_id = auth.uid() or public.can_manage_checklist(id));

-- 6) Der Riegel aus 007 kennt jetzt die volle Rolle.
--    owner_id bleibt allein Sache der Besitzerin oder des Besitzers:
--    wer eine Liste weitergeben darf, soll sie sich nicht aneignen.
create or replace function public.protect_checklist_lifecycle()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_wer uuid := auth.uid();
begin
  if v_wer is null then
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id and v_wer <> old.owner_id then
    raise exception 'Die Besitzerin oder der Besitzer einer Checkliste laesst sich nicht uebertragen'
      using errcode = '42501';
  end if;

  if (new.deleted_at is distinct from old.deleted_at
      or new.archived is distinct from old.archived)
     and not public.can_manage_checklist(old.id) then
    raise exception 'Dafuer brauchst du volle Rechte auf dieser Checkliste'
      using errcode = '42501';
  end if;

  return new;
end $$;

revoke all on function public.protect_checklist_lifecycle() from anon, public;

drop trigger if exists protect_checklist_lifecycle on public.checklists;
create trigger protect_checklist_lifecycle
  before update on public.checklists
  for each row execute function public.protect_checklist_lifecycle();

-- Prüfung
do $$
begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname='public' and p.proname='can_manage_checklist') then
    raise exception 'can_manage_checklist fehlt';
  end if;
  if not exists (select 1 from pg_policies
                 where schemaname='public' and tablename='checklist_shares'
                   and policyname='cl_shares_manage') then
    raise exception 'Regel cl_shares_manage fehlt';
  end if;
  if not exists (select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
                 where c.relname='checklists' and t.tgname='protect_checklist_lifecycle') then
    raise exception 'Trigger fehlt';
  end if;
end $$;
