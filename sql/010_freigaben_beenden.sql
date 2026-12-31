-- 010: Freigaben beenden, Freigaben ablehnen — und ein Schlupfloch zu
--      fremden Checklisten schliessen
--
-- (1) Das Schlupfloch. Seit 005 haben Administratoren keinen Zugriff
--     mehr auf fremde Checklisten: in den Regeln auf `checklists` kommt
--     is_admin() nicht mehr vor. Auf `checklist_shares` aber schon, und
--     zwar für ALLE Befehle. Damit genügten zwei Schritte:
--
--       insert into checklist_shares (checklist_id, shared_with, permission)
--       values ('<fremde Liste>', '<ich selbst>', 'full');
--
--     und can_read_checklist, can_edit_checklist und can_manage_checklist
--     sind erfüllt. 005 war damit in der Praxis aufgehoben.
--
--     Lesen bleibt erlaubt — eine Administratorin muss nachvollziehen
--     können, wer worauf Zugriff hat. Schreiben nicht mehr.
--
-- (2) Wer etwas freigegeben bekommt, darf die Freigabe an sich beenden.
--     Bisher konnte das nur, wer geteilt hat.
--
-- (3) Wer gar nichts freigegeben bekommen will, schaltet es ab.

-- ── (1) ───────────────────────────────────────────────────────────────
drop policy if exists cl_shares_admin on public.checklist_shares;
drop policy if exists cl_shares_admin_read on public.checklist_shares;
create policy cl_shares_admin_read on public.checklist_shares
  for select to authenticated
  using (public.is_admin());

-- ── (2) ───────────────────────────────────────────────────────────────
drop policy if exists cl_shares_leave on public.checklist_shares;
create policy cl_shares_leave on public.checklist_shares
  for delete to authenticated
  using (shared_with = auth.uid());

-- ── (3) ───────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists accepts_shares boolean not null default true;

create or replace function public.check_share_accepted()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_nimmt boolean;
begin
  -- Sich selbst etwas freigeben ergibt keinen Sinn, blockiert aber auch
  -- niemanden: der Fall wird in der App schon abgefangen.
  select p.accepts_shares into v_nimmt
    from public.profiles p where p.id = new.shared_with;

  if v_nimmt is false then
    raise exception 'Diese Person nimmt zurzeit keine Freigaben an.'
      using errcode = '42501';
  end if;
  return new;
end $$;

revoke all on function public.check_share_accepted() from anon, public;

drop trigger if exists check_share_accepted on public.checklist_shares;
create trigger check_share_accepted
  before insert on public.checklist_shares
  for each row execute function public.check_share_accepted();

-- ── Nachprüfen ────────────────────────────────────────────────────────
do $$
begin
  if exists (select 1 from pg_policies
             where schemaname='public' and tablename='checklist_shares'
               and policyname='cl_shares_admin') then
    raise exception 'Die alte Admin-Regel liegt noch auf checklist_shares';
  end if;
  if exists (select 1 from pg_policies
             where schemaname='public' and tablename='checklist_shares'
               and cmd <> 'SELECT' and coalesce(qual,'') like '%is_admin()%') then
    raise exception 'Administratoren koennen noch auf Freigaben schreiben';
  end if;
  if not exists (select 1 from pg_policies
                 where schemaname='public' and tablename='checklist_shares'
                   and policyname='cl_shares_leave') then
    raise exception 'Regel cl_shares_leave fehlt';
  end if;
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='profiles'
                   and column_name='accepts_shares') then
    raise exception 'Spalte accepts_shares fehlt';
  end if;
  if not exists (select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
                 where c.relname='checklist_shares' and t.tgname='check_share_accepted') then
    raise exception 'Trigger check_share_accepted fehlt';
  end if;
end $$;
