create table if not exists public.game_rooms (
  code text primary key,
  name text not null,
  visibility text not null default 'open'
    constraint game_rooms_visibility_check check (visibility in ('open', 'private')),
  time_control integer not null default 10
    constraint game_rooms_time_control_check check (time_control in (3, 5, 10)),
  host_id uuid not null references auth.users (id) on delete cascade,
  guest_id uuid references auth.users (id) on delete set null,
  white_id uuid,
  black_id uuid,
  status text not null default 'waiting'
    constraint game_rooms_status_check check (status in ('waiting', 'playing', 'finished')),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  winner text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.game_rooms enable row level security;
grant select, insert, update on table public.game_rooms to authenticated;

drop policy if exists "Players can see public rooms and rooms they joined" on public.game_rooms;
create policy "Players can see public rooms and rooms they joined"
  on public.game_rooms for select to authenticated
  using (
    visibility = 'open'
    or host_id = (select auth.uid())
    or guest_id = (select auth.uid())
  );

drop policy if exists "Players can create rooms" on public.game_rooms;
create policy "Players can create rooms"
  on public.game_rooms for insert to authenticated
  with check (host_id = (select auth.uid()));

drop policy if exists "Room participants can update rooms" on public.game_rooms;
create policy "Room participants can update rooms"
  on public.game_rooms for update to authenticated
  using (host_id = (select auth.uid()) or guest_id = (select auth.uid()))
  with check (host_id = (select auth.uid()) or guest_id = (select auth.uid()));

create or replace function public.create_game_room(
  room_name text,
  room_visibility text,
  room_time_control integer
) returns public.game_rooms
language plpgsql security definer set search_path = ''
as $$
declare
  new_code text;
  created_room public.game_rooms;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if room_visibility not in ('open', 'private') then raise exception 'Invalid room visibility'; end if;
  if room_time_control not in (3, 5, 10) then raise exception 'Invalid time control'; end if;
  loop
    new_code := upper(substr(md5(random()::text), 1, 6));
    exit when not exists (select 1 from public.game_rooms where code = new_code);
  end loop;
  insert into public.game_rooms (code, name, visibility, time_control, host_id, status)
  values (new_code, coalesce(nullif(trim(room_name), ''), 'PRIVATE ARENA'), room_visibility, room_time_control, auth.uid(), 'waiting')
  returning * into created_room;
  return created_room;
end;
$$;
revoke all on function public.create_game_room(text, text, integer) from public;
grant execute on function public.create_game_room(text, text, integer) to authenticated;

create or replace function public.join_game_room(room_code text)
returns public.game_rooms
language plpgsql security definer set search_path = ''
as $$
declare joined_room public.game_rooms;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into joined_room from public.game_rooms
  where upper(code) = upper(trim(room_code)) for update;
  if joined_room.code is null then raise exception 'Room not found'; end if;
  if joined_room.status <> 'waiting' then raise exception 'Room is not accepting players'; end if;
  if joined_room.host_id = auth.uid() then return joined_room; end if;
  if joined_room.guest_id is not null and joined_room.guest_id <> auth.uid() then raise exception 'Room is full'; end if;
  update public.game_rooms
  set guest_id = auth.uid(), white_id = host_id, black_id = auth.uid(), updated_at = now()
  where code = joined_room.code
  returning * into joined_room;
  return joined_room;
end;
$$;
revoke all on function public.join_game_room(text) from public;
grant execute on function public.join_game_room(text) to authenticated;

create or replace function public.start_game_room(room_code text)
returns public.game_rooms
language plpgsql security definer set search_path = ''
as $$
declare started_room public.game_rooms;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into started_room from public.game_rooms
  where upper(code) = upper(trim(room_code)) for update;
  if started_room.code is null then raise exception 'Room not found'; end if;
  if started_room.host_id <> auth.uid() then raise exception 'Only the room host can start'; end if;
  if started_room.guest_id is null then raise exception 'Waiting for a second player'; end if;
  update public.game_rooms
  set status = 'playing',
      fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      winner = null,
      updated_at = now()
  where code = started_room.code
  returning * into started_room;
  return started_room;
end;
$$;
revoke all on function public.start_game_room(text) from public;
grant execute on function public.start_game_room(text) to authenticated;

create or replace function public.finish_game_room(room_code text, next_fen text, next_winner text)
returns public.game_rooms
language plpgsql security definer set search_path = ''
as $$
declare finished_room public.game_rooms;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into finished_room from public.game_rooms
  where upper(code) = upper(trim(room_code)) for update;
  if finished_room.code is null then raise exception 'Room not found'; end if;
  if finished_room.host_id <> auth.uid() and finished_room.guest_id <> auth.uid() then raise exception 'Not a room participant'; end if;
  update public.game_rooms
  set status = 'finished', fen = next_fen, winner = next_winner, updated_at = now()
  where code = finished_room.code
  returning * into finished_room;
  return finished_room;
end;
$$;
revoke all on function public.finish_game_room(text, text, text) from public;
grant execute on function public.finish_game_room(text, text, text) to authenticated;

do $$
begin
  begin
    alter publication supabase_realtime add table public.game_rooms;
  exception
    when duplicate_object then null;
  end;
end;
$$;
