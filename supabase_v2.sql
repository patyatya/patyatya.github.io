-- Patyatya v2: authors, works, comments, ratings.
-- Run once in Supabase -> SQL Editor. The old "posts" table is kept; its posts are copied into "works".

-- Author profiles (one per user)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  bio         text check (char_length(bio) <= 2000),
  city        text check (char_length(city) <= 60),
  birth_year  int check (birth_year between 1900 and 2030),
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are public" on public.profiles for select using (true);
create policy "users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Create a profile automatically for every new user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)), 40))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for users who signed up before this script
insert into public.profiles (id, name, created_at)
select id, left(coalesce(nullif(trim(raw_user_meta_data ->> 'name'), ''), split_part(email, '@', 1)), 40), created_at
from auth.users
on conflict (id) do nothing;

-- Works (poems, stories, ...)
create table if not exists public.works (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 150),
  genre       text not null default 'other' check (genre in ('poetry', 'prose', 'essay', 'humor', 'other')),
  content     text not null check (char_length(content) between 1 and 100000),
  views       int not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.works enable row level security;
create policy "works are public" on public.works for select using (true);
create policy "users add own works" on public.works for insert to authenticated with check (auth.uid() = user_id);
create policy "users edit own works" on public.works for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users delete own works" on public.works for delete to authenticated using (auth.uid() = user_id);
-- Users may edit only these columns (not "views")
revoke update on public.works from anon, authenticated;
grant update (title, genre, content) on public.works to authenticated;

-- Copy the old journal posts into works
insert into public.works (user_id, title, genre, content, created_at)
select p.user_id, left(split_part(p.content, E'\n', 1), 60), 'other', p.content, p.created_at
from public.posts p
where exists (select 1 from public.profiles pr where pr.id = p.user_id)
  and not exists (select 1 from public.works w where w.user_id = p.user_id and w.created_at = p.created_at);

-- Comments
create table if not exists public.comments (
  id          bigint generated always as identity primary key,
  work_id     bigint not null references public.works (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  content     text not null check (char_length(content) between 1 and 3000),
  created_at  timestamptz not null default now()
);
alter table public.comments enable row level security;
create policy "comments are public" on public.comments for select using (true);
create policy "users add own comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "users or work authors delete comments" on public.comments for delete to authenticated
  using (auth.uid() = user_id or auth.uid() = (select w.user_id from public.works w where w.id = work_id));

-- Ratings: 1..5 stars, one per user per work, not for your own work
create table if not exists public.ratings (
  work_id     bigint not null references public.works (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  score       smallint not null check (score between 1 and 5),
  created_at  timestamptz not null default now(),
  primary key (work_id, user_id)
);
alter table public.ratings enable row level security;
create policy "ratings are public" on public.ratings for select using (true);
create policy "users rate others" on public.ratings for insert to authenticated
  with check (auth.uid() = user_id and auth.uid() <> (select w.user_id from public.works w where w.id = work_id));
create policy "users change own rating" on public.ratings for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users remove own rating" on public.ratings for delete to authenticated using (auth.uid() = user_id);

-- Read counter (anyone may add one view)
create or replace function public.add_view(wid bigint) returns void
language sql security definer set search_path = '' as $$
  update public.works set views = views + 1 where id = wid;
$$;
grant execute on function public.add_view(bigint) to anon, authenticated;

-- Statistics per work
create or replace view public.work_stats with (security_invoker = on) as
select w.id, w.user_id, w.title, w.genre, w.views, w.created_at,
       left(w.content, 300) as excerpt,
       p.name as author,
       coalesce(r.avg_score, 0)::numeric(3, 2) as avg_score,
       coalesce(r.n, 0)::int as n_ratings,
       coalesce(r.points, 0)::int as points,
       coalesce(c.n, 0)::int as n_comments
from public.works w
join public.profiles p on p.id = w.user_id
left join (select work_id, avg(score) as avg_score, count(*) as n, sum(score) as points
           from public.ratings group by work_id) r on r.work_id = w.id
left join (select work_id, count(*) as n from public.comments group by work_id) c on c.work_id = w.id;

-- Statistics per author.
-- fame = all stars received + 1 per comment received + 3 per work
-- sympathy = average star score over all ratings of the author's works
create or replace view public.author_stats with (security_invoker = on) as
select p.id, p.name, p.bio, p.city, p.birth_year, p.created_at,
       count(ws.id)::int as n_works,
       coalesce(sum(ws.n_ratings), 0)::int as n_ratings,
       coalesce(sum(ws.points)::numeric / nullif(sum(ws.n_ratings), 0), 0)::numeric(3, 2) as sympathy,
       (coalesce(sum(ws.points), 0) + coalesce(sum(ws.n_comments), 0) + 3 * count(ws.id))::int as fame
from public.profiles p
left join public.work_stats ws on ws.user_id = p.id
group by p.id;

grant select on public.work_stats, public.author_stats to anon, authenticated;
