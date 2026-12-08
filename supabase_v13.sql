-- Patyatya v13: an email when somebody gives you quills (a gift).
-- Run once in Supabase -> SQL Editor (after supabase_v11.sql).

-- notified_at = the email for this gift was handled. Old gifts count as handled.
alter table public.gifts add column if not exists notified_at timestamptz;
update public.gifts set notified_at = now() where notified_at is null;

-- What to send: one row per new gift. Only the server key (the mail robot) may call this.
create or replace function public.gift_queue()
returns table (gift_id bigint, email text, recipient text, actor text, amount int, note text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.id, u.email::text, rp.name, coalesce(ap.name, 'Patyatya'), g.amount, g.note, g.created_at
  from public.gifts g
  join public.profiles rp on rp.id = g.to_user and rp.email_notify
  join auth.users u on u.id = g.to_user
  left join public.profiles ap on ap.id = g.from_user
  where g.notified_at is null and g.created_at > now() - interval '2 days'
    and u.email is not null and u.email not ilike '%@example.com'
  order by g.created_at;
$$;
revoke execute on function public.gift_queue() from public, anon, authenticated;
grant execute on function public.gift_queue() to service_role;

-- After sending: mark every waiting gift up to this id as handled
create or replace function public.mark_gifts_notified(upto bigint) returns int
language sql security definer set search_path = '' as $$
  with u as (update public.gifts set notified_at = now() where notified_at is null and id <= upto returning 1)
  select count(*)::int from u;
$$;
revoke execute on function public.mark_gifts_notified(bigint) from public, anon, authenticated;
grant execute on function public.mark_gifts_notified(bigint) to service_role;

-- A new gift wakes the mail robot at once, like a new comment (ping_mail_robot from supabase_v11.sql)
drop trigger if exists gifts_ping_mail on public.gifts;
create trigger gifts_ping_mail after insert on public.gifts
  for each statement execute function public.ping_mail_robot();
