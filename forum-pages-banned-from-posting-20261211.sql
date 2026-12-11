-- ============================================================
-- Forum moderation: ban from posting — 2026-12-11
-- Adds profiles.banned_from_posting and enforces it in the
-- posts insert policy, so a banned user cannot publish even
-- if the frontend check is bypassed. Run once in the
-- Supabase SQL Editor. No frontend secret is involved.
-- The frontend (new-post.html) also checks the flag and
-- refuses before any insert attempt, with a clear message.
-- Until this migration runs, the admin "ban from posting"
-- buttons will fail with a clear error toast and nobody is
-- banned (fail-open: the column does not exist yet).
-- ============================================================

-- 1) The flag (default false = can post).
alter table public.profiles
  add column if not exists banned_from_posting boolean not null default false;

-- 2) Tighten the post insert policy: author + not banned.
--    profiles_read is using(true), so the subquery never recurses.
drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts
  for insert with check (
    auth.uid() = author_id
    and not exists (
      select 1 from public.profiles
      where id = auth.uid() and banned_from_posting
    )
  );

-- Verification (run after the above):
-- select column_name, data_type, column_default
--   from information_schema.columns
--   where table_schema = 'public' and table_name = 'profiles'
--     and column_name = 'banned_from_posting';
-- Expected: boolean, default false.
-- select policyname, qual, with_check
--   from pg_policies
--   where tablename = 'posts' and policyname = 'posts_insert_own';
-- Expected: with_check contains 'banned_from_posting'.
