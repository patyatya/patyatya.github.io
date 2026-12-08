-- Patyatya v7: replies to comments.
-- A reply has parent_id = the top comment of its thread (threads are one level deep)
-- and reply_to = the member it answers (shown as "-> name").
-- Run once in Supabase -> SQL Editor (after supabase_v6.sql).

alter table public.comments add column if not exists parent_id bigint references public.comments (id) on delete cascade;
alter table public.comments add column if not exists reply_to uuid references public.profiles (id) on delete set null;
create index if not exists comments_parent_idx on public.comments (parent_id);

-- Check and flatten replies: same work, thread = top comment
create or replace function public.comments_thread() returns trigger
language plpgsql security definer set search_path = '' as $$
declare par record;
begin
  new.reply_to := null;
  if new.parent_id is null then return new; end if;
  select id, work_id, parent_id, user_id into par from public.comments where id = new.parent_id;
  if not found or par.work_id <> new.work_id then
    raise exception 'You can reply only to a comment on the same work';
  end if;
  new.reply_to := par.user_id;
  new.parent_id := coalesce(par.parent_id, par.id);
  return new;
end;
$$;
drop trigger if exists comments_thread on public.comments;
create trigger comments_thread before insert on public.comments
  for each row execute function public.comments_thread();

-- Paid reviews (v6) are paid only for top comments, not for replies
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
      if (select count(*) from public.quill_ledger
          where user_id = new.user_id and reason = 'review' and created_at > now() - interval '1 day') < 10 then
        insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 5, 'review', new.id);
      end if;
      select * into b from public.review_bounties where work_id = new.work_id for update;
      if found and new.parent_id is null and b.remaining >= b.reward
         and not exists (select 1 from public.bounty_payouts where work_id = new.work_id and user_id = new.user_id) then
        insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, b.reward, 'bounty reward', new.id);
        insert into public.bounty_payouts (work_id, user_id, comment_id, amount) values (new.work_id, new.user_id, new.id, b.reward);
        update public.review_bounties set remaining = remaining - b.reward where work_id = new.work_id;
        if b.remaining - b.reward < b.reward then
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

  if auth.uid() = old.user_id and exists (select 1 from public.works where id = old.work_id) then
    if exists (select 1 from public.quill_ledger where reason = 'review' and ref_id = old.id) then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -5, 'review deleted', old.id);
    end if;
    select * into p from public.bounty_payouts where work_id = old.work_id and user_id = old.user_id and comment_id = old.id;
    if found then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -p.amount, 'bounty reward taken back', old.id);
      delete from public.bounty_payouts where work_id = old.work_id and user_id = old.user_id;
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
