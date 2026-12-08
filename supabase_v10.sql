-- Patyatya v10: quills for replies, and email notifications about comments and replies.
-- Run once in Supabase -> SQL Editor (after supabase_v9.sql).

-- ---------- quills ----------
-- +5 "review": a comment (or reply) of 40+ characters on another author's work (max 10 a day) -- as before
-- +3 "reply":  any other reply of 20+ characters to another member, e.g. the author answering a reader
--              under their own work (max 10 a day). One comment never gets both.
create or replace function public.quills_on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  b record;
  p record;
  work_owner uuid;
  got_review boolean := false;
begin
  if tg_op = 'INSERT' then
    select w.user_id into work_owner from public.works w where w.id = new.work_id;
    if char_length(new.content) >= 40 and new.user_id <> work_owner then
      if (select count(*) from public.quill_ledger
          where user_id = new.user_id and reason = 'review' and created_at > now() - interval '1 day') < 10 then
        insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 5, 'review', new.id);
        got_review := true;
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
    -- a reply to another member
    if not got_review and new.parent_id is not null and new.reply_to is not null and new.reply_to <> new.user_id
       and char_length(new.content) >= 20
       and (select count(*) from public.quill_ledger
            where user_id = new.user_id and reason = 'reply' and created_at > now() - interval '1 day') < 10 then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (new.user_id, 3, 'reply', new.id);
    end if;
    return new;
  end if;

  -- DELETE by the writer personally: take the quills back
  if auth.uid() = old.user_id and exists (select 1 from public.works where id = old.work_id) then
    if exists (select 1 from public.quill_ledger where reason = 'review' and ref_id = old.id) then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -5, 'review deleted', old.id);
    end if;
    if exists (select 1 from public.quill_ledger where reason = 'reply' and ref_id = old.id) then
      insert into public.quill_ledger (user_id, amount, reason, ref_id) values (old.user_id, -3, 'reply deleted', old.id);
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

-- ---------- email notifications ----------
-- Members can switch them off in "My profile".
alter table public.profiles add column if not exists email_notify boolean not null default true;
-- notified_at = the email for this comment was handled. Old comments count as handled.
alter table public.comments add column if not exists notified_at timestamptz;
update public.comments set notified_at = now() where notified_at is null;

-- What to send: one row per (comment, person to tell). Only the server key (the mail robot) may call this.
-- kind 'reply' = somebody answered your comment; kind 'comment' = somebody commented on your work.
create or replace function public.notification_queue()
returns table (comment_id bigint, kind text, email text, recipient text, actor text,
               work_id bigint, work_title text, content text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with c as (
    select c.id, c.user_id, c.reply_to, c.content, c.created_at, c.work_id, w.user_id as owner, w.title
    from public.comments c join public.works w on w.id = c.work_id
    where c.notified_at is null and c.created_at > now() - interval '2 days'
  ), events as (
    select c.id, 'reply'::text as kind, c.reply_to as rcpt, c.user_id, c.work_id, c.title, c.content, c.created_at from c
    where c.reply_to is not null and c.reply_to <> c.user_id
    union all
    select c.id, 'comment', c.owner, c.user_id, c.work_id, c.title, c.content, c.created_at from c
    where c.owner <> c.user_id and (c.reply_to is null or c.reply_to <> c.owner)
  )
  select e.id, e.kind, u.email::text, rp.name, ap.name, e.work_id, e.title, e.content, e.created_at
  from events e
  join public.profiles rp on rp.id = e.rcpt and rp.email_notify
  join auth.users u on u.id = e.rcpt
  join public.profiles ap on ap.id = e.user_id
  where u.email is not null and u.email not ilike '%@example.com'
  order by e.created_at;
$$;
revoke execute on function public.notification_queue() from public, anon, authenticated;
grant execute on function public.notification_queue() to service_role;

-- After sending: mark every waiting comment up to this id as handled
create or replace function public.mark_notified(upto bigint) returns int
language sql security definer set search_path = '' as $$
  with u as (update public.comments set notified_at = now() where notified_at is null and id <= upto returning 1)
  select count(*)::int from u;
$$;
revoke execute on function public.mark_notified(bigint) from public, anon, authenticated;
grant execute on function public.mark_notified(bigint) to service_role;
