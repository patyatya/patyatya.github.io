-- Patyatya v4: internal currency "quills" and paid announcements on the main page.
-- Run once in Supabase -> SQL Editor (after supabase_v3.sql).
--
-- Earn:  +10 per publication (max 5 per day), +5 per review (comment of 40+ characters on another
--        author's work, max 10 per day), +100 per contest win (counted automatically).
-- Spend: 30 quills = announce your work on the main page for 24 hours.
-- Only the database writes the ledger (triggers and functions); users cannot insert into it.

create table if not exists public.quill_ledger (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  amount      int not null,
  reason      text not null,
  ref_id      bigint,
  created_at  timestamptz not null default now()
);
create index if not exists quill_ledger_user on public.quill_ledger (user_id);
create index if not exists quill_ledger_ref on public.quill_ledger (reason, ref_id);
alter table public.quill_ledger enable row level security;
create policy "users see own ledger" on public.quill_ledger for select to authenticated using (auth.uid() = user_id);

create table if not exists public.announcements (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  work_id     bigint not null references public.works (id) on delete cascade,
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now()
);
alter table public.announcements enable row level security;
create policy "announcements are public" on public.announcements for select using (true);

-- ---------- earning: publications ----------
create or replace function public.quills_on_work() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.quill_ledger
        where user_id = new.user_id and reason = 'publication' and created_at > now() - interval '1 day') < 5 then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 10, 'publication', new.id);
    end if;
    return new;
  end if;
  -- DELETE: take the reward back, but not when the whole account is being deleted
  if exists (select 1 from public.profiles where id = old.user_id)
     and exists (select 1 from public.quill_ledger where reason = 'publication' and ref_id = old.id) then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -10, 'publication deleted', old.id);
  end if;
  return old;
end;
$$;
drop trigger if exists works_quills on public.works;
create trigger works_quills after insert or delete on public.works
  for each row execute function public.quills_on_work();

-- ---------- earning: reviews ----------
create or replace function public.quills_on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if char_length(new.content) >= 40
       and new.user_id <> (select w.user_id from public.works w where w.id = new.work_id)
       and (select count(*) from public.quill_ledger
            where user_id = new.user_id and reason = 'review' and created_at > now() - interval '1 day') < 10 then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 5, 'review', new.id);
    end if;
    return new;
  end if;
  -- DELETE: only when the reviewer deletes the comment personally
  -- (not when the work's author deletes it, and not when the work itself is deleted)
  if auth.uid() = old.user_id
     and exists (select 1 from public.works where id = old.work_id)
     and exists (select 1 from public.quill_ledger where reason = 'review' and ref_id = old.id) then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -5, 'review deleted', old.id);
  end if;
  return old;
end;
$$;
drop trigger if exists comments_quills on public.comments;
create trigger comments_quills after insert or delete on public.comments
  for each row execute function public.quills_on_comment();

-- ---------- rewards for what was already published ----------
insert into public.quill_ledger (user_id, amount, reason, ref_id, created_at)
select w.user_id, 10, 'publication', w.id, w.created_at
from public.works w
where not exists (select 1 from public.quill_ledger l where l.reason = 'publication' and l.ref_id = w.id);

insert into public.quill_ledger (user_id, amount, reason, ref_id, created_at)
select c.user_id, 5, 'review', c.id, c.created_at
from public.comments c
join public.works w on w.id = c.work_id
where char_length(c.content) >= 40 and c.user_id <> w.user_id
  and not exists (select 1 from public.quill_ledger l where l.reason = 'review' and l.ref_id = c.id);

-- ---------- balance (anyone may look) ----------
create or replace function public.quill_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(amount) from public.quill_ledger where user_id = uid), 0)
          + 100 * (select count(*) from public.contest_winners where user_id = uid))::int;
$$;
grant execute on function public.quill_balance(uuid) to anon, authenticated;

-- ---------- spending: announce a work for 24 hours ----------
create or replace function public.announce_work(wid bigint) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  until timestamptz;
begin
  if uid is null then raise exception 'Please sign in first'; end if;
  if not exists (select 1 from public.works where id = wid and user_id = uid) then
    raise exception 'You can announce only your own works';
  end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));   -- no double spending from two tabs
  if exists (select 1 from public.announcements where work_id = wid and ends_at > now()) then
    raise exception 'This work is already announced';
  end if;
  if public.quill_balance(uid) < 30 then
    raise exception 'Not enough quills: an announcement costs 30';
  end if;
  insert into public.quill_ledger (user_id, amount, reason, ref_id) values (uid, -30, 'announcement', wid);
  insert into public.announcements (user_id, work_id, ends_at) values (uid, wid, now() + interval '24 hours')
  returning ends_at into until;
  return until;
end;
$$;
revoke execute on function public.announce_work(bigint) from public, anon;
grant execute on function public.announce_work(bigint) to authenticated;

-- ---------- what is announced right now ----------
create or replace view public.announcement_feed with (security_invoker = on) as
select a.id as announcement_id, a.ends_at, ws.*
from public.announcements a
join public.work_stats ws on ws.id = a.work_id
where a.ends_at > now();
grant select on public.announcement_feed to anon, authenticated;
