-- Forum group-admin batch — 2026-12-11
-- Group picture + remove-member + conversation update policies.
-- Run in the Supabase SQL Editor ONE statement at a time, in order
-- (the editor shows one result per execution). Safe to re-run.
-- NOTE: checked forum-supabase-schema.sql — there is NO existing
-- UPDATE policy on public.conversations, so nothing is replaced;
-- conversations_update_admin below is the first one.
-- RLS lesson (2026-12-11): cross-table checks in policy quals must go
-- through the existing LANGUAGE plpgsql SECURITY DEFINER helpers
-- (is_conversation_creator / is_admin). Never a raw EXISTS subquery
-- and never a LANGUAGE sql helper (inlining -> 42P17 recursion).

-- 1) Group picture column.
alter table public.conversations
  add column if not exists avatar_url text;

-- 2) Group creator or forum admin may remove members.
drop policy if exists "members_delete_by_admin" on public.conversation_members;
create policy "members_delete_by_admin" on public.conversation_members
  for delete
  using (public.is_conversation_creator(conversation_id) or public.is_admin());

-- 3) Group creator or forum admin may update the conversation
--    (avatar_url / title).
drop policy if exists "conversations_update_admin" on public.conversations;
create policy "conversations_update_admin" on public.conversations
  for update
  using (public.is_conversation_creator(id) or public.is_admin())
  with check (public.is_conversation_creator(id) or public.is_admin());

-- Verification (run after the above, one at a time):
-- select column_name, data_type, is_nullable
--   from information_schema.columns
--   where table_schema = 'public' and table_name = 'conversations'
--     and column_name = 'avatar_url';
--   -- expect 1 row: avatar_url | text | YES
-- select tablename, policyname, cmd, qual, with_check
--   from pg_policies
--   where schemaname = 'public'
--     and policyname in ('members_delete_by_admin', 'conversations_update_admin')
--   order by tablename, policyname;
--   -- expect 2 rows: DELETE on conversation_members and UPDATE on
--   -- conversations, quals calling is_conversation_creator / is_admin.
-- select p.proname, l.lanname
--   from pg_proc p join pg_language l on l.oid = p.prolang
--   where p.pronamespace = 'public'::regnamespace
--     and p.proname in ('is_conversation_creator', 'is_admin');
--   -- expect lanname = 'plpgsql' for both (never 'sql').
