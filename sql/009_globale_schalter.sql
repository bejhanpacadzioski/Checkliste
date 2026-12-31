-- 009: Globale Schalter für die ganze App
--
-- Der Name `app_settings` war schon vergeben — und zwar für etwas
-- anderes: eine Tabelle PRO ORGANISATION (organization_id not null) mit
-- app_name, language und theme. Da der Anmelde-Trigger jedem Konto eine
-- eigene Organisation anlegt, wäre eine Einstellung dort gerade nicht
-- „für alle“, sondern für genau eine Person. Deshalb eine eigene
-- Tabelle mit eigenem Namen; die bestehende bleibt unberührt.
--
-- „Reisen“ war bisher nur ein Häkchen im eigenen Profil (profiles.show_trips).
-- Jede neue Person bekam den Bereich sofort zu sehen, obwohl er noch nicht
-- fertig ist. Es fehlte eine Ebene darüber: ein Schalter, der für alle gilt
-- und nur der obersten Verwaltung gehört.
--
-- Schlüssel/Wert statt einer Spalte pro Funktion, damit der nächste Schalter
-- keine Migration mehr braucht.

create table if not exists public.global_flags (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.global_flags enable row level security;

-- Lesen muss jede angemeldete Person dürfen: die App kann die Navigation
-- sonst nicht aufbauen. Hier steht nichts Persönliches drin.
drop policy if exists global_flags_read on public.global_flags;
create policy global_flags_read on public.global_flags
  for select to authenticated
  using (true);

-- Schreiben nur die oberste Verwaltung — nicht die Administratorin einer
-- einzelnen Organisation: dieser Schalter gilt für alle.
drop policy if exists global_flags_write on public.global_flags;
create policy global_flags_write on public.global_flags
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Vorerst aus. Wer den Bereich sehen will, bekommt ihn freigeschaltet.
insert into public.global_flags (key, value)
values ('trips_enabled', 'false'::jsonb)
on conflict (key) do nothing;

-- updated_at und updated_by nicht dem Client überlassen
create or replace function public.stamp_global_flags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

revoke all on function public.stamp_global_flags() from anon, public;

drop trigger if exists stamp_global_flags on public.global_flags;
create trigger stamp_global_flags
  before insert or update on public.global_flags
  for each row execute function public.stamp_global_flags();

do $$
begin
  if not exists (select 1 from public.global_flags where key = 'trips_enabled') then
    raise exception 'Schalter trips_enabled fehlt';
  end if;
  if (select count(*) from pg_policies
      where schemaname = 'public' and tablename = 'global_flags') <> 2 then
    raise exception 'Es müssen genau zwei Regeln auf global_flags liegen';
  end if;
  if not exists (select 1 from pg_tables
                 where schemaname = 'public' and tablename = 'global_flags' and rowsecurity) then
    raise exception 'RLS ist auf global_flags nicht eingeschaltet';
  end if;
end $$;
