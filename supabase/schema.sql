-- Menschenverzeichnis – Datenbankschema für Supabase
-- Projekt: uakioxhypckbhnqciury
--
-- Dieses Schema ist bereits in der verbundenen Supabase-Instanz angelegt.
-- Die Datei dient zur Dokumentation und zum Wiederherstellen.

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

create or replace function public.set_people_updated_at()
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
  execute function public.set_people_updated_at();

comment on table public.people is
  'Tobis Personen-Datenbank (Menschenverzeichnis). Privat pro owner_id über RLS.';
