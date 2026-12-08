-- Patyatya v6: paid review requests ("bounties").
-- The author offers R quills per review for up to K reviews. R*K quills are frozen at once.
-- Every qualifying review (40+ characters, on another author's work, first paid review of that
-- reviewer on that work) is paid R automatically. Cancel = unused quills come back.
-- Run once in Supabase -> SQL Editor (after supabase_v5.sql).

create table if not exists public.review_bounties (
  work_id     bigint primary key references public.works (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  reward      int not null check (reward between 1 and 1000),
  remaining   int not null check (remaining >= 0),       -- quills still frozen
  created_at  timestamptz not null default now()
);
alter table public.review_bounties enable row level security;
create policy "bounties are public" on public.review_bounties for select using (true);

create table if not exists public.bounty_payouts (
  work_id     bigint not null references public.works (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  comment_id  bigint not null,
  amount      int not null,
  created_at  timestamptz not null default now(),
  primary key (work_id, user_id)
);
alter table public.bounty_payouts enable row level security;
create policy "payouts are public" on public.bounty_payouts for select using (true);

-- ---------- offer / cancel ----------
create or replace function public.offer_bounty(wid bigint, reward int, reviews int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  old_left int;
  total int := reward * reviews;
begin
  if uid is null then raise exception 'Please sign in first'; end if;
  if not exists (select 1 from public.works where id = wid and user_id = uid) then
    raise exception 'You can ask for reviews only on your own works';
  end if;
  if reward < 1 or reward > 1000 then raise exception 'Reward per review must be from 1 to 1000 quills'; end if;
  if reviews < 1 or reviews > 50 then raise exception 'Number of reviews must be from 1 to 50'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  -- An old offer on this work: give its unused quills back first
  select remaining into old_left from public.review_bounties where work_id = wid;
  if coalesce(old_left, 0) > 0 then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (uid, old_left, 'bounty refund', wid);
  end if;
  if public.quill_balance(uid) < total then
    raise exception 'Not enough quills: you need %', total;
  end if;
  insert into public.quill_ledger (user_id, amount, reason, ref_id) values (uid, -total, 'bounty escrow', wid);
  insert into public.review_bounties (work_id, user_id, reward, remaining)
  values (wid, uid, reward, total)
  on conflict (work_id) do update set reward = excluded.reward, remaining = excluded.remaining, created_at = now();
  update public.works set wants_reviews = true where id = wid;
  return total;
end;
$$;

create or replace function public.cancel_bounty(wid bigint) returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  left_q int;
begin
  if not exists (select 1 from public.works where id = wid and user_id = uid) then
    raise exception 'You can cancel only on your own works';
  end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  select remaining into left_q from public.review_bounties where work_id = wid;
  if coalesce(left_q, 0) > 0 then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (uid, left_q, 'bounty refund', wid);
  end if;
  delete from public.review_bounties where work_id = wid;
  update public.works set wants_reviews = false where id = wid;
  return coalesce(left_q, 0);
end;
$$;
revoke execute on function public.offer_bounty(bigint, int, int) from public, anon;
revoke execute on function public.cancel_bounty(bigint) from public, anon;
grant execute on function public.offer_bounty(bigint, int, int) to authenticated;
grant execute on function public.cancel_bounty(bigint) to authenticated;

-- ---------- pay reviewers (extends the review trigger from v4) ----------
create or replace function public.quills_on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  b record;
  p record;
  work_owner uuid;
begin
  if tg_op = 'INSERT' then
    select w.user_id into work_owner from public.works w where w.id = new.work_id;
    if char_length(new.content) >= 40 and new.user_id <> work_owner then
      -- normal +5 for a review (max 10 per day)
      if (select count(*) from public.quill_ledger
          where user_id = new.user_id and reason = 'review' and created_at > now() - interval '1 day') < 10 then
        insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 5, 'review', new.id);
      end if;
      -- bounty: once per reviewer per work, while frozen quills last
      select * into b from public.review_bounties where work_id = new.work_id for update;
      if found and b.remaining >= b.reward
         and not exists (select 1 from public.bounty_payouts where work_id = new.work_id and user_id = new.user_id) then
        insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, b.reward, 'bounty reward', new.id);
        insert into public.bounty_payouts (work_id, user_id, comment_id, amount) values (new.work_id, new.user_id, new.id, b.reward);
        update public.review_bounties set remaining = remaining - b.reward where work_id = new.work_id;
        if b.remaining - b.reward < b.reward then
          -- not enough for one more review: give the rest back and close the offer
          if b.remaining - b.reward > 0 then
            insert into public.quill_ledger (user_id, amount, reason, ref_id)
            values (b.user_id, b.remaining - b.reward, 'bounty refund', new.work_id);
          end if;
          delete from public.review_bounties where work_id = new.work_id;
          update public.works set wants_reviews = false where id = new.work_id;
        end if;
      end if;
    end if;
    return new;
  end if;

  -- DELETE by the reviewer personally: take back the +5 and the bounty reward
  if auth.uid() = old.user_id and exists (select 1 from public.works where id = old.work_id) then
    if exists (select 1 from public.quill_ledger where reason = 'review' and ref_id = old.id) then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -5, 'review deleted', old.id);
    end if;
    select * into p from public.bounty_payouts where work_id = old.work_id and user_id = old.user_id and comment_id = old.id;
    if found then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -p.amount, 'bounty reward taken back', old.id);
      delete from public.bounty_payouts where work_id = old.work_id and user_id = old.user_id;
      -- the reward goes back to the offer if it is still open, otherwise to the author
      if exists (select 1 from public.review_bounties where work_id = old.work_id) then
        update public.review_bounties set remaining = remaining + p.amount where work_id = old.work_id;
      else
        insert into public.quill_ledger (user_id, amount, reason, ref_id)
        select w.user_id, p.amount, 'bounty refund', w.id from public.works w where w.id = old.work_id;
      end if;
    end if;
  end if;
  return old;
end;
$$;

-- ---------- a deleted work gives its frozen quills back ----------
create or replace function public.refund_bounty_on_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
declare left_q int;
begin
  select remaining into left_q from public.review_bounties where work_id = old.id;
  if coalesce(left_q, 0) > 0 and exists (select 1 from public.profiles where id = old.user_id) then
    insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, left_q, 'bounty refund', old.id);
  end if;
  return old;
end;
$$;
drop trigger if exists works_refund_bounty on public.works;
create trigger works_refund_bounty before delete on public.works
  for each row execute function public.refund_bounty_on_delete();
