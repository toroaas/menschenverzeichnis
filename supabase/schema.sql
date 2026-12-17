-- Menschenverzeichnis – Datenbankschema für Supabase
-- Projekt: ldwackbexwhihbsibdze (eigene Instanz der Personen-Datenbank)
--
-- Dieses Schema ist in der verbundenen Supabase-Instanz angelegt.
-- Die Datei dient zur Dokumentation und zum Wiederherstellen.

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

-- Legt beim Registrieren automatisch das Benutzername-Profil an.
-- Konten ohne username-Metadaten (z. B. andere Apps im selben Projekt)
-- werden nicht angefasst.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
  v_display text;
begin
  v_username := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  if v_username = '' then
    return new;
  end if;
  if v_username !~ '^[a-z0-9][a-z0-9._-]{2,19}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;
  v_display := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  if v_display = '' then
    v_display := v_username;
  end if;
  begin
    insert into public.profiles (id, username, display_name)
    values (new.id, v_username, left(v_display, 80));
  exception
    when unique_violation then
      raise exception 'username_taken' using errcode = '23505';
  end;
  return new;
end;
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;

create trigger on_auth_user_created_people_profile
  after insert on auth.users
  for each row
  execute function public.handle_new_user_profile();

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

-- Prüft vor der Registrierung, ob ein Benutzername noch frei ist.
create or replace function public.username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when lower(trim(coalesce(p_username, ''))) !~ '^[a-z0-9][a-z0-9._-]{2,19}$' then false
    else not exists (
      select 1
      from public.profiles p
      where p.username = lower(trim(coalesce(p_username, '')))
    )
  end;
$$;

revoke all on function public.login_email_for_username(text) from public;
revoke all on function public.username_available(text) from public;
grant execute on function public.login_email_for_username(text) to anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

comment on table public.people is
  'Tobis Personen-Datenbank (Menschenverzeichnis). Privat pro owner_id über RLS.';
comment on table public.profiles is
  'Benutzername je Auth-Konto für das Menschenverzeichnis.';
