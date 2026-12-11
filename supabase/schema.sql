-- Discipline Fire: Supabase Schema for Users & Real-Time Duels
-- Run this script in your Supabase Dashboard -> SQL Editor

-- 1. Users table (synced from Telegram Mini App)
create table if not exists public.users (
  telegram_id bigint primary key,
  first_name text not null,
  last_name text,
  username text,
  photo_url text,
  streak integer not null default 0,
  freezes integer not null default 2,
  today_completed integer not null default 0,
  today_total integer not null default 0,
  today_date text not null default '',
  completed_habits_today jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Duels table (created via ?startapp=duel_<id>)
create table if not exists public.duels (
  id text primary key,
  challenger_id bigint not null references public.users(telegram_id) on delete cascade,
  opponent_id bigint references public.users(telegram_id) on delete set null,
  duration_days integer not null default 7,
  status text not null default 'pending' check (status in ('pending', 'active', 'finished')),
  challenger_score integer not null default 0,
  opponent_score integer not null default 0,
  created_at timestamptz not null default now(),
  started_at timestamptz
);

create index if not exists idx_duels_challenger_id on public.duels(challenger_id);
create index if not exists idx_duels_opponent_id on public.duels(opponent_id);

-- 3. Enable Row Level Security (client-accessible policies for Mini App)
-- Note: For strict production security, validate Telegram initData HMAC in a Supabase Edge Function.
alter table public.users enable row level security;
alter table public.duels enable row level security;

drop policy if exists "Allow public read users" on public.users;
create policy "Allow public read users"
  on public.users for select
  using (true);

drop policy if exists "Allow public upsert users" on public.users;
create policy "Allow public upsert users"
  on public.users for insert
  with check (true);

drop policy if exists "Allow public update users" on public.users;
create policy "Allow public update users"
  on public.users for update
  using (true)
  with check (true);

drop policy if exists "Allow public read duels" on public.duels;
create policy "Allow public read duels"
  on public.duels for select
  using (true);

drop policy if exists "Allow public insert duels" on public.duels;
create policy "Allow public insert duels"
  on public.duels for insert
  with check (true);

drop policy if exists "Allow public update duels" on public.duels;
create policy "Allow public update duels"
  on public.duels for update
  using (true)
  with check (true);

-- 4. Enable Realtime updates for live duel progress bars
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'users'
  ) then
    alter publication supabase_realtime add table public.users;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'duels'
  ) then
    alter publication supabase_realtime add table public.duels;
  end if;
end $$;
