create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  birth_date date,
  avatar_url text,
  rating integer not null default 1000,
  games_played integer not null default 0,
  wins integer not null default 0,
  draws integer not null default 0,
  losses integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_rating_nonnegative check (rating >= 0),
  constraint profiles_stats_nonnegative check (
    games_played >= 0 and wins >= 0 and draws >= 0 and losses >= 0
  )
);

alter table public.profiles enable row level security;

grant select on table public.profiles to authenticated;
grant update (nickname, birth_date, avatar_url)
  on table public.profiles to authenticated;

drop policy if exists "Players can read their own profile" on public.profiles;
create policy "Players can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Players can update their own profile" on public.profiles;
create policy "Players can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.create_player_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  player_nickname text;
  player_avatar text;
begin
  player_nickname := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Player'
  );
  player_avatar := coalesce(
    nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(new.raw_user_meta_data ->> 'picture', '')
  );

  insert into public.profiles (id, nickname, avatar_url)
  values (new.id, player_nickname, player_avatar)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.create_player_profile();

insert into public.profiles (id, nickname, avatar_url)
select
  users.id,
  coalesce(
    nullif(trim(users.raw_user_meta_data ->> 'nickname'), ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    'Player'
  ),
  coalesce(
    nullif(users.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(users.raw_user_meta_data ->> 'picture', '')
  )
from auth.users as users
on conflict (id) do nothing;

create or replace function public.protect_profile_statistics()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) = old.id and (
    new.rating is distinct from old.rating
    or new.games_played is distinct from old.games_played
    or new.wins is distinct from old.wins
    or new.draws is distinct from old.draws
    or new.losses is distinct from old.losses
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'Protected profile fields are managed by the game service';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_statistics_before_update on public.profiles;
create trigger protect_profile_statistics_before_update
  before update on public.profiles
  for each row execute procedure public.protect_profile_statistics();

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/avif', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Players can upload their own avatar" on storage.objects;
create policy "Players can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Players can update their own avatar" on storage.objects;
create policy "Players can update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Players can delete their own avatar" on storage.objects;
create policy "Players can delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
