-- Patyatya journal: run this once in Supabase -> SQL Editor -> New query -> Run.

create table if not exists public.posts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author      text not null check (char_length(author) between 1 and 40),
  content     text not null check (char_length(content) between 1 and 5000),
  created_at  timestamptz not null default now()
);

alter table public.posts enable row level security;

-- Anyone (even not signed in) can read all posts.
create policy "posts are public"
  on public.posts for select
  using (true);

-- Signed-in users can publish posts only under their own account.
create policy "users write own posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users can delete only their own posts.
create policy "users delete own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);
