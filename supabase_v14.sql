-- Patyatya v14: an author may rate their own work too (it is still only one rating per user per work).
-- Run once in the Supabase SQL editor.

drop policy if exists "users rate others" on public.ratings;
drop policy if exists "users rate works" on public.ratings;
create policy "users rate works" on public.ratings for insert to authenticated
  with check (auth.uid() = user_id);
