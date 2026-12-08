-- Patyatya v9: the bouts-rimés game ("буриме").
-- A rhyme set = two pairs of rhymes, e.g. "палка, жалко, лодка, селедка".
-- Line rhymes: line 1 = pair 1 first, line 2 = pair 2 first, line 3 = pair 1 second, line 4 = pair 2 second (ABAB).
-- A bouts-rimés = four lines; each line = free text (up to 50 characters) + its fixed rhyme.
-- Votes: 3 (laugh), 2 (smile), 0 (flat), -1 (unhappy). Rating = sum of votes.
-- Quills: +5 for a new bouts-rimés (max 3 a day), +3 for a new rhyme set (max 3 a day),
--         +100 for the bouts-rimés of the week (highest rating among those added that week).
-- Run once in Supabase -> SQL Editor (after supabase_v8.sql).

-- Forbidden in all game text: links, < >, quotes, @ # $ [ ] & ^
create or replace function public.burime_text_ok(s text) returns boolean
language sql immutable as $$
  select s !~* '(https?|<|>|"|''|@|#|\$|\[|\]|&|\^)';
$$;

create table if not exists public.burime_rhymes (
  id          bigint generated always as identity primary key,
  user_id     uuid default auth.uid() references public.profiles (id) on delete set null,  -- not shown
  p1a text not null, p1b text not null, p2a text not null, p2b text not null,
  created_at  timestamptz not null default now(),
  check (char_length(p1a) between 1 and 12 and char_length(p1b) between 1 and 12
     and char_length(p2a) between 1 and 12 and char_length(p2b) between 1 and 12),
  check (public.burime_text_ok(p1a || ' ' || p1b || ' ' || p2a || ' ' || p2b))
);
alter table public.burime_rhymes enable row level security;
create policy "rhymes are public" on public.burime_rhymes for select using (true);
create policy "members add rhymes" on public.burime_rhymes for insert to authenticated with check (user_id = auth.uid());

create table if not exists public.burimes (
  id          bigint generated always as identity primary key,
  user_id     uuid default auth.uid() references public.profiles (id) on delete set null,  -- null = anonymous
  t1 text not null, t2 text not null, t3 text not null, t4 text not null,   -- the free part of each line
  r1 text not null, r2 text not null, r3 text not null, r4 text not null,   -- the rhyme at the end of each line
  created_at  timestamptz not null default now(),
  check (char_length(t1) between 1 and 50 and char_length(t2) between 1 and 50
     and char_length(t3) between 1 and 50 and char_length(t4) between 1 and 50),
  check (char_length(r1) between 1 and 12 and char_length(r2) between 1 and 12
     and char_length(r3) between 1 and 12 and char_length(r4) between 1 and 12),
  check (public.burime_text_ok(t1 || ' ' || t2 || ' ' || t3 || ' ' || t4 || ' ' || r1 || ' ' || r2 || ' ' || r3 || ' ' || r4))
);
alter table public.burimes enable row level security;
create policy "burimes are public" on public.burimes for select using (true);
create policy "members add burimes" on public.burimes for insert to authenticated with check (user_id = auth.uid());
create policy "authors delete own burimes" on public.burimes for delete to authenticated using (user_id = auth.uid());

create table if not exists public.burime_votes (
  burime_id   bigint not null references public.burimes (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  score       int not null check (score in (3, 2, 0, -1)),
  created_at  timestamptz not null default now(),
  primary key (burime_id, user_id)
);
alter table public.burime_votes enable row level security;
create policy "votes are public" on public.burime_votes for select using (true);
create policy "members vote, not for own" on public.burime_votes for insert to authenticated
  with check (user_id = auth.uid()
              and not exists (select 1 from public.burimes b where b.id = burime_id and b.user_id = auth.uid()));
create policy "members change own vote" on public.burime_votes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- feed with rating ----------
create or replace view public.burime_stats with (security_invoker = on) as
select b.id, b.user_id, p.name as author, b.t1, b.t2, b.t3, b.t4, b.r1, b.r2, b.r3, b.r4, b.created_at,
       coalesce(sum(v.score), 0)::int as rating, count(v.user_id)::int as n_votes,
       date_trunc('week', b.created_at at time zone 'Europe/Moscow')::date as week
from public.burimes b
left join public.profiles p on p.id = b.user_id
left join public.burime_votes v on v.burime_id = b.id
group by b.id, p.name;
grant select on public.burime_stats to anon, authenticated;

-- Bouts-rimés of the week: best rating (> 0) among those added in a finished week; tie = the earlier one
create or replace view public.burime_winners with (security_invoker = on) as
select distinct on (week) week, id, user_id, author, rating, t1, r1
from public.burime_stats
where user_id is not null and rating > 0
  and week < date_trunc('week', now() at time zone 'Europe/Moscow')::date
order by week, rating desc, created_at;
grant select on public.burime_winners to anon, authenticated;

-- ---------- quills ----------
create or replace function public.quills_on_burime() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is not null and (select count(*) from public.quill_ledger
        where user_id = new.user_id and reason = 'burime' and created_at > now() - interval '1 day') < 3 then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 5, 'burime', new.id);
    end if;
    return new;
  end if;
  if old.user_id is not null and exists (select 1 from public.profiles where id = old.user_id)
     and exists (select 1 from public.quill_ledger where reason = 'burime' and ref_id = old.id) then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -5, 'burime deleted', old.id);
  end if;
  return old;
end;
$$;
drop trigger if exists burimes_quills on public.burimes;
create trigger burimes_quills after insert or delete on public.burimes
  for each row execute function public.quills_on_burime();

create or replace function public.quills_on_rhymes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and (select count(*) from public.quill_ledger
      where user_id = new.user_id and reason = 'rhymes' and created_at > now() - interval '1 day') < 3 then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 3, 'rhymes', new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists rhymes_quills on public.burime_rhymes;
create trigger rhymes_quills after insert on public.burime_rhymes
  for each row execute function public.quills_on_rhymes();

-- balance: ledger + contest wins (100) + commentator weeks (200) + bouts-rimés weeks (100)
create or replace function public.quill_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(amount) from public.quill_ledger where user_id = uid), 0)
          + 100 * (select count(*) from public.contest_winners where user_id = uid)
          + 200 * (select count(*) from public.weekly_champions where user_id = uid)
          + 100 * (select count(*) from public.burime_winners where user_id = uid))::int;
$$;
grant execute on function public.quill_balance(uuid) to anon, authenticated;

-- ---------- the first rhymes and the first bouts-rimés (anonymous) ----------
insert into public.burime_rhymes (user_id, p1a, p1b, p2a, p2b)
select null, 'палка', 'жалко', 'лодка', 'селедка'
where not exists (select 1 from public.burime_rhymes);
insert into public.burime_rhymes (user_id, p1a, p1b, p2a, p2b) values
  (null, 'ночь', 'прочь', 'кот', 'компот'),
  (null, 'весна', 'сосна', 'вокзал', 'сказал'),
  (null, 'чайник', 'начальник', 'луна', 'стена'),
  (null, 'перо', 'метро', 'зима', 'сама'),
  (null, 'дождик', 'художник', 'окно', 'кино');
insert into public.burimes (user_id, t1, t2, t3, t4, r1, r2, r3, r4)
select null, 'Вот буриме, оно как', 'Как утешительная', 'Прошу, сыграй, ведь нам не', 'Будь ты хоть вобла, хоть',
       'палка', 'лодка', 'жалко', 'селедка'
where not exists (select 1 from public.burimes);
