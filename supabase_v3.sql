-- Patyatya v3: monthly contests, topics, review requests, collections.
-- Run once in Supabase -> SQL Editor (after supabase_v2.sql).

-- ---------- New columns on works ----------
alter table public.works add column if not exists topic text
  check (topic in ('love', 'nature', 'city', 'life', 'philosophy', 'faith', 'war', 'fantasy', 'childhood', 'humor'));
alter table public.works add column if not exists wants_reviews boolean not null default false;
alter table public.works add column if not exists contest_month date;

-- One contest entry per author per month
create unique index if not exists works_one_entry_per_month on public.works (user_id, contest_month)
  where contest_month is not null;

-- Users may edit these columns (contest_month and views are not editable)
grant update (title, genre, content, topic, wants_reviews) on public.works to authenticated;

-- A contest entry always goes to the CURRENT month (Moscow time), whatever the client sends
create or replace function public.set_contest_month() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.contest_month is not null then
    new.contest_month := date_trunc('month', now() at time zone 'Europe/Moscow')::date;
  end if;
  return new;
end;
$$;
drop trigger if exists works_contest_month on public.works;
create trigger works_contest_month before insert on public.works
  for each row execute function public.set_contest_month();

-- ---------- Contest themes, one per month ----------
create table if not exists public.contest_themes (
  month        date primary key,
  title        text not null,
  description  text not null
);
alter table public.contest_themes enable row level security;
create policy "contest themes are public" on public.contest_themes for select using (true);

insert into public.contest_themes (month, title, description)
select g.m::date, t.title, t.description
from generate_series(date '2026-12-01', date '2029-12-01', interval '1 month') with ordinality as g(m, i)
join (values
  (0,  'City lyrics',        'Poems and prose about the city: streets, trams, windows, crowds and loneliness.'),
  (1,  'Winter tales',       'Snow, cold, warm kitchens, long nights and small winter miracles.'),
  (2,  'Love lyrics',        'Love in all its forms: first, lost, quiet, impossible, everyday.'),
  (3,  'Spring awakening',   'Thaw, first green, new beginnings, hope after a long winter.'),
  (4,  'Childhood',          'Memories, games, grandparents, the world seen through a child''s eyes.'),
  (5,  'Landscape lyrics',   'Nature and landscapes: fields, forests, rivers, sky and the seasons.'),
  (6,  'Dreams and night',   'Night, dreams, insomnia, stars and what we see with closed eyes.'),
  (7,  'The sea',            'Sea, shore, ships, waves, distance and waiting.'),
  (8,  'Roads and journeys', 'Trains, roads, departures, arrivals and the people we meet on the way.'),
  (9,  'Memory',             'What we remember and what we forget: people, places, old photographs.'),
  (10, 'Autumn',             'Leaves, rain, harvest, farewell and the quiet beauty of decline.'),
  (11, 'Time and eternity',  'Clocks, ages, the moment and the eternal, what stays and what passes.')
) as t(k, title, description) on t.k = (g.i - 1) % 12
on conflict (month) do nothing;

-- ---------- Statistics per work (new columns are added at the end) ----------
create or replace view public.work_stats with (security_invoker = on) as
select w.id, w.user_id, w.title, w.genre, w.views, w.created_at,
       left(w.content, 300) as excerpt,
       p.name as author,
       coalesce(r.avg_score, 0)::numeric(3, 2) as avg_score,
       coalesce(r.n, 0)::int as n_ratings,
       coalesce(r.points, 0)::int as points,
       coalesce(c.n, 0)::int as n_comments,
       w.topic, w.wants_reviews, w.contest_month
from public.works w
join public.profiles p on p.id = w.user_id
left join (select work_id, avg(score) as avg_score, count(*) as n, sum(score) as points
           from public.ratings group by work_id) r on r.work_id = w.id
left join (select work_id, count(*) as n from public.comments group by work_id) c on c.work_id = w.id;

-- ---------- Contest leaderboard ----------
-- score = average stars, pulled toward 3.0 when there are few ratings (two "virtual" 3-star votes)
create or replace view public.contest_entries with (security_invoker = on) as
select ws.*,
       round((ws.points + 6.0) / (ws.n_ratings + 2), 2) as contest_score,
       rank() over (partition by ws.contest_month
                    order by (ws.points + 6.0) / (ws.n_ratings + 2) desc, ws.n_ratings desc) as place
from public.work_stats ws
where ws.contest_month is not null;

-- "Review champion": who wrote the most real comments (40+ characters, not on own work) in a month
create or replace view public.review_stats with (security_invoker = on) as
select s.month, s.user_id, s.name, s.n_reviews,
       rank() over (partition by s.month order by s.n_reviews desc) as place
from (
  select date_trunc('month', c.created_at at time zone 'Europe/Moscow')::date as month,
         c.user_id, p.name, count(*)::int as n_reviews
  from public.comments c
  join public.works w on w.id = c.work_id
  join public.profiles p on p.id = c.user_id
  where w.user_id <> c.user_id and char_length(c.content) >= 40
  group by 1, 2, 3
) s;

-- Winners of finished months
create or replace view public.contest_winners with (security_invoker = on) as
select e.contest_month as month, 'theme'::text as kind, e.user_id, e.author as name, e.id as work_id, e.title
from public.contest_entries e
where e.place = 1 and e.n_ratings > 0
  and e.contest_month < date_trunc('month', now() at time zone 'Europe/Moscow')::date
union all
select r.month, 'reviews'::text, r.user_id, r.name, null::bigint, null::text
from public.review_stats r
where r.place = 1
  and r.month < date_trunc('month', now() at time zone 'Europe/Moscow')::date;

-- ---------- Collections ("books" made of an author's works) ----------
create table if not exists public.collections (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 150),
  description  text check (char_length(description) <= 2000),
  created_at   timestamptz not null default now()
);
alter table public.collections enable row level security;
create policy "collections are public" on public.collections for select using (true);
create policy "users add own collections" on public.collections for insert to authenticated with check (auth.uid() = user_id);
create policy "users edit own collections" on public.collections for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users delete own collections" on public.collections for delete to authenticated using (auth.uid() = user_id);

create table if not exists public.collection_items (
  collection_id  bigint not null references public.collections (id) on delete cascade,
  work_id        bigint not null references public.works (id) on delete cascade,
  position       int not null default 0,
  primary key (collection_id, work_id)
);
alter table public.collection_items enable row level security;
create policy "collection items are public" on public.collection_items for select using (true);
create policy "owners add items" on public.collection_items for insert to authenticated
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
          and exists (select 1 from public.works w where w.id = work_id and w.user_id = auth.uid()));
create policy "owners remove items" on public.collection_items for delete to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()));

grant select on public.work_stats, public.contest_entries, public.review_stats, public.contest_winners to anon, authenticated;
