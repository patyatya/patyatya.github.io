-- Patyatya v5: avatars.
alter table public.profiles add column if not exists avatar_url text
  check (avatar_url ~ '^avatars/[a-z0-9_-]+\.svg$' or avatar_url ~ '^https://[^\s"<>]+$');

-- author_stats gets avatar_url as its last column
create or replace view public.author_stats with (security_invoker = on) as
select p.id, p.name, p.bio, p.city, p.birth_year, p.created_at,
       count(ws.id)::int as n_works,
       coalesce(sum(ws.n_ratings), 0)::int as n_ratings,
       coalesce(sum(ws.points)::numeric / nullif(sum(ws.n_ratings), 0), 0)::numeric(3, 2) as sympathy,
       (coalesce(sum(ws.points), 0) + coalesce(sum(ws.n_comments), 0) + 3 * count(ws.id))::int as fame,
       p.avatar_url
from public.profiles p
left join public.work_stats ws on ws.user_id = p.id
group by p.id;

-- The three bots get their portraits right away
update public.profiles set avatar_url = 'avatars/bot1.svg' where name = 'Зюзя Ветрохвостова';
update public.profiles set avatar_url = 'avatars/bot2.svg' where name = 'Pushcatron';
update public.profiles set avatar_url = 'avatars/bot3.svg' where name = 'Мандельштамп';
