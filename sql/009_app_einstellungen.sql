-- 009: Globale Schalter für die ganze App
--
-- „Reisen“ war bisher nur ein Häkchen im eigenen Profil (profiles.show_trips).
-- Jede neue Person bekam den Bereich sofort zu sehen, obwohl er noch nicht
-- fertig ist. Es fehlte eine Ebene darüber: ein Schalter, der für alle gilt
-- und nur der obersten Verwaltung gehört.
--
-- Schlüssel/Wert statt einer Spalte pro Funktion, damit der nächste Schalter
-- keine Migration mehr braucht.

create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.app_settings enable row level security;

-- Lesen muss jede angemeldete Person dürfen: die App kann die Navigation
-- sonst nicht aufbauen. Hier steht nichts Persönliches drin.
drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read on public.app_settings
  for select to authenticated
  using (true);

-- Schreiben nur die oberste Verwaltung — nicht die Administratorin einer
-- einzelnen Organisation: dieser Schalter gilt für alle.
drop policy if exists app_settings_write on public.app_settings;
create policy app_settings_write on public.app_settings
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Vorerst aus. Wer den Bereich sehen will, bekommt ihn freigeschaltet.
insert into public.app_settings (key, value)
values ('trips_enabled', 'false'::jsonb)
on conflict (key) do nothing;

-- updated_at und updated_by nicht dem Client überlassen
create or replace function public.stamp_app_settings()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

revoke all on function public.stamp_app_settings() from anon, public;

drop trigger if exists stamp_app_settings on public.app_settings;
create trigger stamp_app_settings
  before insert or update on public.app_settings
  for each row execute function public.stamp_app_settings();

do $$
begin
  if not exists (select 1 from public.app_settings where key = 'trips_enabled') then
    raise exception 'Schalter trips_enabled fehlt';
  end if;
  if (select count(*) from pg_policies
      where schemaname = 'public' and tablename = 'app_settings') <> 2 then
    raise exception 'Es müssen genau zwei Regeln auf app_settings liegen';
  end if;
  if not exists (select 1 from pg_tables
                 where schemaname = 'public' and tablename = 'app_settings' and rowsecurity) then
    raise exception 'RLS ist auf app_settings nicht eingeschaltet';
  end if;
end $$;
