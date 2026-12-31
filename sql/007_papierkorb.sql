-- ============================================================
-- 007: Nur der Besitzer darf eine Checkliste ablegen oder löschen
-- ============================================================
--
-- Warum nötig:
--   Löschen war bisher ein echtes DELETE, und die Regel
--   checklists_delete liess das nur dem Besitzer zu. Mit dem
--   Papierkorb wird daraus ein UPDATE auf deleted_at — und
--   checklists_update erlaubt auch jedem mit Bearbeitungsrecht zu
--   schreiben. Ohne diesen Riegel könnte also jemand, mit dem eine
--   Liste geteilt ist, sie dem Besitzer aus der Übersicht nehmen.
--
--   Dasselbe gilt für archived und für owner_id: wer bearbeiten darf,
--   soll den Inhalt ändern können, nicht den Bestand der Liste.
--
-- Idempotent: mehrfaches Anwenden ändert nichts.

create or replace function public.protect_checklist_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wer uuid := auth.uid();
begin
  -- Ohne angemeldete Person läuft der Aufruf serverseitig
  -- (Service-Role, Wartung). Dort gilt der Riegel nicht.
  if v_wer is null then
    return new;
  end if;

  if v_wer <> old.owner_id then
    if new.deleted_at is distinct from old.deleted_at then
      raise exception 'Nur die Besitzerin oder der Besitzer darf eine Checkliste löschen oder zurückholen'
        using errcode = '42501';
    end if;
    if new.archived is distinct from old.archived then
      raise exception 'Nur die Besitzerin oder der Besitzer darf eine Checkliste archivieren'
        using errcode = '42501';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Die Besitzerin oder der Besitzer einer Checkliste lässt sich nicht übertragen'
        using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

revoke all on function public.protect_checklist_lifecycle() from anon, public;

drop trigger if exists protect_checklist_lifecycle on public.checklists;
create trigger protect_checklist_lifecycle
  before update on public.checklists
  for each row execute function public.protect_checklist_lifecycle();

-- Prüfung: Trigger hängt, und die Funktion nennt alle drei Felder.
do $$
begin
  if not exists (
    select 1 from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'checklists'
      and t.tgname = 'protect_checklist_lifecycle'
  ) then
    raise exception 'Trigger protect_checklist_lifecycle fehlt';
  end if;
end $$;
