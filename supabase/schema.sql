-- Menschenverzeichnis – Datenbankschema für Supabase
-- Projekt: ldwackbexwhihbsibdze (eigene Instanz der Personen-Datenbank)
--
-- Dieses Schema ist in der verbundenen Supabase-Instanz angelegt.
-- Die Datei dient zur Dokumentation und zum Wiederherstellen.
--
-- Hinweis: Die öffentliche Registrierung ist in Supabase deaktiviert
-- (disable_signup = true). Es gibt genau ein Konto (user11@gmail.com,
-- Benutzername user11), dem die Personen im Verzeichnis gehören.

-- ---------------------------------------------------------------
-- Personen
-- ---------------------------------------------------------------

create table public.people (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 200),
  nickname text not null default '',
  categories text[] not null default '{}',
  role text not null default '',
  topics text[] not null default '{}',
  skills text[] not null default '{}',
  location text not null default '',
  how_met text not null default '',
  email text not null default '',
  phone text not null default '',
  website text not null default '',
  extra_contacts text not null default '',
  birthday date,
  last_contact date,
  notes text not null default '',
  source text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.people enable row level security;

-- Kein Zugriff für anonyme Besucher.
revoke all on table public.people from anon, authenticated;
grant select, insert, update, delete on table public.people to authenticated;

create index people_owner_id_idx on public.people (owner_id);

-- Jeder angemeldete Nutzer sieht und ändert nur seine eigenen Personen.
create policy "people_select_own" on public.people
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "people_insert_own" on public.people
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "people_update_own" on public.people
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "people_delete_own" on public.people
  for delete to authenticated
  using (owner_id = (select auth.uid()));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger people_set_updated_at
  before update on public.people
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------
-- Benutzername-Profil je Auth-Konto
-- ---------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username = lower(username)
    and username ~ '^[a-z0-9][a-z0-9._-]{2,19}$'
  )
);

create unique index profiles_username_key on public.profiles (username);

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Löst den Benutzernamen zur bei Supabase gespeicherten Login-Adresse auf.
create or replace function public.login_email_for_username(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.username = lower(trim(coalesce(p_username, '')))
  limit 1;
$$;

revoke all on function public.login_email_for_username(text) from public;
grant execute on function public.login_email_for_username(text) to anon, authenticated;

comment on table public.people is
  'Tobis Personen-Datenbank (Menschenverzeichnis). Privat pro owner_id über RLS.';
comment on table public.profiles is
  'Benutzername je Auth-Konto für das Menschenverzeichnis.';
