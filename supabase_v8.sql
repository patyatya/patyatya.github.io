-- Patyatya v8: commentator of the week (+200 quills) and quill gifts between members.
-- Run once in Supabase -> SQL Editor (after supabase_v7.sql).

-- ---------- commentator of the week ----------
-- Counted: comments (also replies) of 40+ characters on works of other authors.
-- Weeks are Monday-Sunday, Moscow time. A finished week's leader gets 200 quills automatically
-- (counted inside quill_balance, like contest wins). Tie: whoever started commenting earlier that week.
create or replace view public.weekly_commenters with (security_invoker = on) as
select date_trunc('week', c.created_at at time zone 'Europe/Moscow')::date as week,
       c.user_id, p.name, count(*)::int as n_comments, min(c.created_at) as first_at
from public.comments c
join public.works w on w.id = c.work_id
join public.profiles p on p.id = c.user_id
where char_length(c.content) >= 40 and c.user_id <> w.user_id
group by 1, 2, 3;
grant select on public.weekly_commenters to anon, authenticated;

create or replace view public.weekly_champions with (security_invoker = on) as
select distinct on (week) week, user_id, name, n_comments
from public.weekly_commenters
where week < date_trunc('week', now() at time zone 'Europe/Moscow')::date
order by week, n_comments desc, first_at;
grant select on public.weekly_champions to anon, authenticated;

-- ---------- gifts ----------
create table if not exists public.gifts (
  id          bigint generated always as identity primary key,
  from_user   uuid references public.profiles (id) on delete set null,
  to_user     uuid references public.profiles (id) on delete set null,
  amount      int not null check (amount > 0),
  note        text check (char_length(note) <= 300),
  created_at  timestamptz not null default now()
);
alter table public.gifts enable row level security;
create policy "giver and receiver see a gift" on public.gifts for select to authenticated
  using (auth.uid() = from_user or auth.uid() = to_user);

create or replace function public.give_quills(to_uid uuid, amount int, note text default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  gid bigint;
begin
  if uid is null then raise exception 'Please sign in first'; end if;
  if to_uid = uid then raise exception 'You cannot give quills to yourself'; end if;
  if not exists (select 1 from public.profiles where id = to_uid) then raise exception 'No such member'; end if;
  if amount is null or amount < 1 then raise exception 'Give at least 1 quill'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if public.quill_balance(uid) < amount then raise exception 'Not enough quills'; end if;
  insert into public.gifts (from_user, to_user, amount, note)
  values (uid, to_uid, amount, nullif(left(btrim(coalesce(note, '')), 300), '')) returning id into gid;
  insert into public.quill_ledger (user_id, amount, reason, ref_id) values (uid, -amount, 'gift sent', gid);
  insert into public.quill_ledger (user_id, amount, reason, ref_id) values (to_uid, amount, 'gift received', gid);
  return gid;
end;
$$;
revoke execute on function public.give_quills(uuid, int, text) from public, anon;
grant execute on function public.give_quills(uuid, int, text) to authenticated;

-- ---------- balance: ledger + contest wins (100) + weeks as top commentator (200) ----------
create or replace function public.quill_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(amount) from public.quill_ledger where user_id = uid), 0)
          + 100 * (select count(*) from public.contest_winners where user_id = uid)
          + 200 * (select count(*) from public.weekly_champions where user_id = uid))::int;
$$;
grant execute on function public.quill_balance(uuid) to anon, authenticated;
