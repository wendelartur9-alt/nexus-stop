-- NEXUS STOP: salas multiplayer e lobby em tempo real
-- Execute este arquivo inteiro no Supabase Dashboard > SQL Editor > New query.

create extension if not exists pgcrypto;

create table if not exists public.nexus_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-Z0-9]{6}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  letter text,
  started_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.nexus_room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.nexus_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 18),
  score integer not null default 0 check (score >= 0),
  created_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create index if not exists nexus_room_players_room_id_idx on public.nexus_room_players(room_id);

alter table public.nexus_rooms enable row level security;
alter table public.nexus_room_players enable row level security;

drop policy if exists "Authenticated users can find rooms" on public.nexus_rooms;
create policy "Authenticated users can find rooms"
on public.nexus_rooms for select to authenticated using (true);

drop policy if exists "Authenticated users can create rooms" on public.nexus_rooms;
create policy "Authenticated users can create rooms"
on public.nexus_rooms for insert to authenticated with check (auth.uid() = host_id);

drop policy if exists "Host can update own room" on public.nexus_rooms;
create policy "Host can update own room"
on public.nexus_rooms for update to authenticated
using (auth.uid() = host_id) with check (auth.uid() = host_id);

drop policy if exists "Authenticated users can see room players" on public.nexus_room_players;
create policy "Authenticated users can see room players"
on public.nexus_room_players for select to authenticated using (true);

drop policy if exists "Users can join as themselves" on public.nexus_room_players;
create policy "Users can join as themselves"
on public.nexus_room_players for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update their own player row" on public.nexus_room_players;
create policy "Users can update their own player row"
on public.nexus_room_players for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can leave their own room" on public.nexus_room_players;
create policy "Users can leave their own room"
on public.nexus_room_players for delete to authenticated using (auth.uid() = user_id);

-- Habilita eventos Postgres Changes para atualizar o lobby em todos os clientes.
do $$
begin
  alter publication supabase_realtime add table public.nexus_rooms;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.nexus_room_players;
exception when duplicate_object then null;
end $$;
