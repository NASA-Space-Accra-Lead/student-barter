-- ============================================================================
--  Barter Hall — Supabase schema (Postgres + RLS)
--  Run this in the Supabase SQL editor, then point DATABASE_URL at the same
--  project so Drizzle and Supabase Auth share one database.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------ profiles
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           text not null unique,
  name            text not null,
  university      text not null,
  level           text,
  bio             text,
  want_category   text,
  verified        boolean not null default false,
  vouches         integer not null default 0,
  swaps_completed integer not null default 0,
  rating          integer not null default 0,   -- out of 500 (470 == 4.70)
  nickname        text,                          -- pseudonym shown while anonymous is on
  anonymous       boolean not null default false,
  hall            text,                          -- free-text hall/hostel area
  lat             double precision,              -- opt-in approx. location, rounded to ~1 km before storage
  lng             double precision,
  location_updated_at timestamptz,
  created_at      timestamptz not null default now()
);

-- For databases created before the privacy columns existed:
alter table public.profiles add column if not exists nickname text;
alter table public.profiles add column if not exists anonymous boolean not null default false;
alter table public.profiles add column if not exists hall text;
alter table public.profiles add column if not exists lat double precision;
alter table public.profiles add column if not exists lng double precision;
alter table public.profiles add column if not exists location_updated_at timestamptz;

-- --------------------------------------------------------------------- items
create table if not exists public.items (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  detail        text,
  quantity      text not null default '1',
  category      text not null,
  condition     text not null default 'Gently used',
  campus        text not null,
  glyph         text not null default 'box',
  want          text not null,
  want_category text not null,
  status        text not null default 'active',
  created_at    timestamptz not null default now()
);
create index if not exists items_owner_idx on public.items (owner_id);
create index if not exists items_campus_idx on public.items (campus);

-- -------------------------------------------------------------------- offers
create table if not exists public.offers (
  id           uuid primary key default gen_random_uuid(),
  proposer_id  uuid not null references public.profiles (id) on delete cascade,
  responder_id uuid not null references public.profiles (id) on delete cascade,
  offer_item_id uuid not null references public.items (id) on delete cascade,
  want_item_id  uuid not null references public.items (id) on delete cascade,
  status       text not null default 'proposed',  -- proposed | agreed | declined | completed
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists offers_proposer_idx on public.offers (proposer_id);
create index if not exists offers_responder_idx on public.offers (responder_id);

-- ----------------------------------------------------------------- messages
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  offer_id   uuid not null references public.offers (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_offer_idx on public.messages (offer_id);

-- ------------------------------------------------------- profile auto-create
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, university, level, verified)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'university', 'UG · Legon'),
    new.raw_user_meta_data ->> 'level',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.offers enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable"
  on public.profiles for select using (true);

drop policy if exists "own profile is writable" on public.profiles;
create policy "own profile is writable"
  on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "items are readable" on public.items;
create policy "items are readable" on public.items for select using (true);

drop policy if exists "own items are writable" on public.items;
create policy "own items are writable" on public.items
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "offers are visible to both sides" on public.offers;
create policy "offers are visible to both sides" on public.offers
  for select using (auth.uid() = proposer_id or auth.uid() = responder_id);

drop policy if exists "offers can be raised by the owner of the given item" on public.offers;
create policy "offers can be raised by the owner of the given item" on public.offers
  for insert with check (auth.uid() = proposer_id);

drop policy if exists "offers can be answered by both sides" on public.offers;
create policy "offers can be answered by both sides" on public.offers
  for update using (auth.uid() = proposer_id or auth.uid() = responder_id);

drop policy if exists "messages visible to both sides" on public.messages;
create policy "messages visible to both sides" on public.messages
  for select using (
    exists (
      select 1 from public.offers o
      where o.id = offer_id
        and (o.proposer_id = auth.uid() or o.responder_id = auth.uid())
    )
  );

drop policy if exists "messages authored by sender" on public.messages;
create policy "messages authored by sender" on public.messages
  for insert with check (auth.uid() = sender_id);

-- Realtime for live board updates (optional)
alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.offers;
