-- Patyatya v11: start the mail robot right after a new comment (instead of checking every 10 minutes).
-- The database calls GitHub: "run the workflow notify.yml". The GitHub token lives in Supabase Vault
-- under the name 'github_token' (added separately, by the site owner). Without it nothing happens.
-- Run once in Supabase -> SQL Editor (after supabase_v10.sql).

create extension if not exists pg_net;

create or replace function public.ping_mail_robot() returns trigger
language plpgsql security definer set search_path = '' as $$
declare tok text;
begin
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'github_token' limit 1;
  if tok is null then return null; end if;
  perform net.http_post(
    url := 'https://api.github.com/repos/patyatya/patyatya.github.io/actions/workflows/notify.yml/dispatches',
    body := jsonb_build_object('ref', 'main'),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || tok,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'patyatya-database'));
  return null;
end;
$$;
revoke execute on function public.ping_mail_robot() from public, anon, authenticated;

-- once per insert statement (not per row)
drop trigger if exists comments_ping_mail on public.comments;
create trigger comments_ping_mail after insert on public.comments
  for each statement execute function public.ping_mail_robot();
