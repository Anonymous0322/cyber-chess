grant select on table public.profiles to authenticated;
grant update (nickname, birth_date, avatar_url)
  on table public.profiles to authenticated;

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
