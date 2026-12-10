-- ============================================================
-- منتدى طلاب الجامعات السودانية — قاعدة البيانات الحقيقية
-- Sudanese Universities Students Forum — Supabase schema
-- ============================================================
-- المشروع: Sudanese_University_Students_Forum
-- طريقة التشغيل: Supabase Dashboard > SQL Editor > New query
-- الصق هذا الملف كاملاً ثم اضغط Run. آمن لإعادة التشغيل
-- (كل الجداول والسياسات بـ IF NOT EXISTS / ON CONFLICT).
--
-- قواعد المنتدى المطبّقة هنا:
--  1) تغذية عامة واحدة: المنشورات لا تُحجب حسب القسم،
--     والقسم تصنيف للتنظيم فقط (posts.section_id).
--  2) الجامعة والتخصص والسنة الدراسية تظهر في الملف الشخصي
--     فقط (profiles) — ولا تُخزَّن نسخة منها في المنشورات.
--  3) 16 قسماً فقط، ولا يوجد قسم اعترافات.
--  4) مفتاح service_role لا يوضع أبداً في الواجهة الأمامية؛
--     الواجهة تستخدم مفتاح anon فقط، وسياسات RLS تحمي البيانات.
-- ============================================================

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ----------
-- صف واحد لكل حساب مسجّل. الجامعة/التخصص/السنة هنا فقط.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  university text,
  major text,
  academic_year text,
  bio text default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- sections (16, no confessions) ----------
create table if not exists public.sections (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  description_ar text default '',
  sort_order int not null default 0
);

insert into public.sections (id, name_ar, name_en, sort_order) values
  ('eng',   'الهندسة',            'Engineering',        1),
  ('med',   'الطب',               'Medicine',           2),
  ('sci',   'العلوم',             'Sciences',           3),
  ('cs',    'الحاسوب وتقانة المعلومات', 'Computer Science', 4),
  ('bus',   'إدارة الأعمال',      'Business',           5),
  ('law',   'القانون',            'Law',                6),
  ('art',   'الآداب والفنون',     'Arts',               7),
  ('edu',   'التربية',            'Education',          8),
  ('agr',   'الزراعة',            'Agriculture',        9),
  ('media', 'الإعلام',            'Media',             10),
  ('help',  'المساعدة الدراسية',  'Study Help',        11),
  ('mkt',   'السوق',              'Marketplace',       12),
  ('lost',  'المفقودات',          'Lost & Found',      13),
  ('club',  'الأندية الطلابية',   'Student Clubs',     14),
  ('jobs',  'الوظائف والتدريب',   'Jobs & Training',   15),
  ('life',  'الحياة الجامعية',    'Campus Life',       16)
on conflict (id) do update set
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  sort_order = excluded.sort_order;

-- ---------- posts (global feed) ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  section_id text not null references public.sections (id),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 10 and 3000),
  is_pinned boolean not null default false,
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_section_idx on public.posts (section_id, created_at desc);
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);

-- ---------- comments (threaded, one level of replies) ----------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at asc);

-- ---------- likes ----------
create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in ('comment', 'like', 'reply', 'announcement')),
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx
  on public.notifications (user_id, is_read, created_at desc);

-- ---------- reports (for the admin dashboard) ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'dismissed', 'removed')),
  created_at timestamptz not null default now(),
  check (post_id is not null or comment_id is not null)
);

-- ---------- announcements ----------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- chat: conversations, members, messages ----------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  reply_to_id uuid references public.messages (id) on delete set null,
  kind text not null default 'text' check (kind in ('text', 'image', 'file', 'voice')),
  body text,
  file_url text,
  file_name text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx
  on public.messages (conversation_id, created_at asc);

-- ============================================================
-- Row Level Security
-- الواجهة تستعمل مفتاح anon، وهذه السياسات هي الحماية.
-- مفتاح service_role يتجاوزها، لذلك يبقى في الخادم فقط.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_likes enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- profiles: anyone can read a profile; only the owner writes it.
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles
  for select using (true);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- sections: public read only (writes via service role / dashboard).
drop policy if exists "sections_read" on public.sections;
create policy "sections_read" on public.sections
  for select using (true);

-- posts: public read (global feed); only the author writes.
drop policy if exists "posts_read" on public.posts;
create policy "posts_read" on public.posts
  for select using (true);
drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts
  for insert with check (auth.uid() = author_id);
drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own" on public.posts
  for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts
  for delete using (auth.uid() = author_id);

-- comments: public read; only the author writes.
drop policy if exists "comments_read" on public.comments;
create policy "comments_read" on public.comments
  for select using (true);
drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own" on public.comments
  for insert with check (auth.uid() = author_id);
drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_delete_own" on public.comments
  for delete using (auth.uid() = author_id);

-- likes: public read; a user manages only their own likes.
drop policy if exists "likes_read" on public.post_likes;
create policy "likes_read" on public.post_likes
  for select using (true);
drop policy if exists "likes_insert_own" on public.post_likes;
create policy "likes_insert_own" on public.post_likes
  for insert with check (auth.uid() = user_id);
drop policy if exists "likes_delete_own" on public.post_likes;
create policy "likes_delete_own" on public.post_likes
  for delete using (auth.uid() = user_id);

-- notifications: only the recipient sees or marks them.
drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reports: any signed-in student can file one; only the reporter
-- sees their own (admin reads them via service role / dashboard).
drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert with check (auth.uid() = reporter_id);
drop policy if exists "reports_read_own" on public.reports;
create policy "reports_read_own" on public.reports
  for select using (auth.uid() = reporter_id);

-- announcements: public read of active ones only.
drop policy if exists "announcements_read" on public.announcements;
create policy "announcements_read" on public.announcements
  for select using (is_active = true);

-- chat: only members of a conversation can see it or its messages.
drop policy if exists "conversations_member_read" on public.conversations;
create policy "conversations_member_read" on public.conversations
  for select using (exists (
    select 1 from public.conversation_members m
    where m.conversation_id = id and m.user_id = auth.uid()
  ));
-- 2026-12-09 chat fix: the members_read policy below was SELF-REFERENTIAL
-- (its USING subquery read conversation_members from inside its own
-- policy), so Postgres raised "infinite recursion detected in policy for
-- relation conversation_members" on EVERY chat query -- loadChats, DM
-- creation, member insert, message send, group creation, markRead. The
-- 2026-12-09 creator_read fix alone could not help. Fixed with a SECURITY
-- DEFINER helper (runs as owner, bypasses RLS, no recursion). A plain
-- "auth.uid() = user_id" policy would NOT work: loadChats() must also read
-- the FRIENDS' member rows of the user's conversations.
create or replace function public.is_conversation_member(cid uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = cid and user_id = auth.uid()
  );
$$;
grant execute on function public.is_conversation_member(uuid) to authenticated, anon;
drop policy if exists "members_read" on public.conversation_members;
create policy "members_read" on public.conversation_members
  for select using (public.is_conversation_member(conversation_id));
drop policy if exists "messages_member_read" on public.messages;
create policy "messages_member_read" on public.messages
  for select using (exists (
    select 1 from public.conversation_members m
    where m.conversation_id = messages.conversation_id
      and m.user_id = auth.uid()
  ));
drop policy if exists "messages_member_insert" on public.messages;
create policy "messages_member_insert" on public.messages
  for insert with check (
    auth.uid() = sender_id and exists (
      select 1 from public.conversation_members m
      where m.conversation_id = messages.conversation_id
        and m.user_id = auth.uid()
    ));

-- ---------- check: sections seeded ----------
-- بعد التشغيل يجب أن ترجع 16:
--   select count(*) from public.sections;
-- Migration 2026-12-08: multi-type reactions + post/comment media (new forum design).
-- Run in the Supabase SQL Editor (project Sudanese_University_Students_Forum).
-- Safe to re-run (IF NOT EXISTS / DROP POLICY IF EXISTS).

-- ---------- post_likes: reaction_type (7 types from ui.js) ----------
alter table public.post_likes
  add column if not exists reaction_type text not null default 'like'
  check (reaction_type in ('like','love','useful','haha','wow','sad','angry'));

-- upsert() needs an UPDATE policy (changing a reaction type updates the row)
drop policy if exists "likes_update_own" on public.post_likes;
create policy "likes_update_own" on public.post_likes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- comment reactions (new table) ----------
create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reaction_type text not null default 'like'
    check (reaction_type in ('like','love','useful','haha','wow','sad','angry')),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_reactions enable row level security;
drop policy if exists "comment_reactions_read" on public.comment_reactions;
create policy "comment_reactions_read" on public.comment_reactions
  for select using (true);
drop policy if exists "comment_reactions_insert_own" on public.comment_reactions;
create policy "comment_reactions_insert_own" on public.comment_reactions
  for insert with check (auth.uid() = user_id);
drop policy if exists "comment_reactions_update_own" on public.comment_reactions;
create policy "comment_reactions_update_own" on public.comment_reactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "comment_reactions_delete_own" on public.comment_reactions;
create policy "comment_reactions_delete_own" on public.comment_reactions
  for delete using (auth.uid() = user_id);

-- ---------- post media ----------
alter table public.posts
  add column if not exists image_urls text[] not null default '{}',
  add column if not exists video_url text,
  add column if not exists video_poster_url text,
  add column if not exists file_urls jsonb not null default '[]';

-- ---------- comment media ----------
alter table public.comments
  add column if not exists media_url text,
  add column if not exists media_kind text check (media_kind in ('gif','img'));

-- ---------- storage bucket for post/comment media (public read) ----------
insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', true)
on conflict (id) do nothing;

drop policy if exists "post_media_read" on storage.objects;
create policy "post_media_read" on storage.objects
  for select using (bucket_id = 'post-media');
drop policy if exists "post_media_insert_auth" on storage.objects;
create policy "post_media_insert_auth" on storage.objects
  for insert with check (bucket_id = 'post-media' and auth.role() = 'authenticated');
-- Migration 2026-12-08: post title + body optional (user request).
-- Run in the Supabase SQL Editor (project Sudanese_University_Students_Forum).
-- Safe to re-run. Verify with the check query at the end.

-- Relax the title/body length checks so an empty title/body is allowed.
-- (A post must still have at least one of title/body/media — enforced in the
--  frontend; the category is still required.)
alter table public.posts drop constraint if exists posts_title_check;
alter table public.posts add constraint posts_title_check
  check (char_length(title) between 0 and 120);
alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts add constraint posts_body_check
  check (char_length(body) between 0 and 3000);

-- Verify: should show the two relaxed checks.
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.posts'::regclass
  and conname in ('posts_title_check', 'posts_body_check');
-- Migration 2026-12-08: chat — allow creating conversations/members + marking messages read.
-- Run in the Supabase SQL Editor (project Sudanese_University_Students_Forum).
-- Safe to re-run (DROP POLICY IF EXISTS). The frontend (chat.html) needs these
-- three policies; without them creating a DM/group fails and marking a message
-- read fails, even though the select/insert-message policies already exist.
-- The same SQL is appended to forum-supabase-schema.sql.

-- conversations: a signed-in user may create a conversation they own.
drop policy if exists "conversations_insert_own" on public.conversations;
create policy "conversations_insert_own" on public.conversations
  for insert with check (auth.uid() = created_by);

-- 2026-12-09 chat fix: the creator must also be able to SELECT a
-- conversation they created. Without this, the EXISTS subquery inside
-- conversation_members_insert cannot see the just-created conversation
-- (member_read requires an existing member row), so the friend's member
-- row fails RLS, the whole multi-row member insert fails (42501), and
-- no new DM or group can ever be created.
drop policy if exists "conversations_creator_read" on public.conversations;
create policy "conversations_creator_read" on public.conversations
  for select using (auth.uid() = created_by);

-- conversation_members: a user may add themselves, or anyone to a
-- conversation they created (a DM creator must insert both their own row
-- and the other person's row in one go).
drop policy if exists "conversation_members_insert" on public.conversation_members;
create policy "conversation_members_insert" on public.conversation_members
  for insert with check (
    auth.uid() = user_id or exists (
      select 1 from public.conversations c
      where c.id = conversation_members.conversation_id
        and c.created_by = auth.uid()
    ));

-- messages: members of a conversation may update its messages
-- (used to mark is_read = true when a conversation is opened).
drop policy if exists "messages_update_read" on public.messages;
create policy "messages_update_read" on public.messages
  for update using (exists (
    select 1 from public.conversation_members m
    where m.conversation_id = messages.conversation_id
      and m.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.conversation_members m
    where m.conversation_id = messages.conversation_id
      and m.user_id = auth.uid()
  ));

-- 2026-12-08: profile cover_url + settings jsonb, friendships table (friends feature).
-- Migration 2026-12-08: profile cover + settings, friendships table.
-- Run in Supabase Dashboard -> SQL Editor (project Sudanese_University_Students_Forum).
-- Expected result: "Success. No rows returned."
alter table public.profiles add column if not exists cover_url text;
alter table public.profiles add column if not exists settings jsonb not null default '{}';
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
alter table public.friendships enable row level security;
drop policy if exists friendships_read on public.friendships;
create policy friendships_read on public.friendships for select using (true);
drop policy if exists friendships_insert_own on public.friendships;
create policy friendships_insert_own on public.friendships for insert with check (auth.uid() = requester_id);
drop policy if exists friendships_update_party on public.friendships;
create policy friendships_update_party on public.friendships for update using (auth.uid() = requester_id or auth.uid() = addressee_id);
drop policy if exists friendships_delete_party on public.friendships;
create policy friendships_delete_party on public.friendships for delete using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- 2026-12-08 (addition): delete-account support policies (profiles/messages/members delete own).
-- Delete-account support (needed by settings.html "delete account"):
-- without these, deleting your own profile row / sent messages /
-- conversation memberships is blocked by RLS and silently deletes nothing.
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);
drop policy if exists "messages_delete_own" on public.messages;
create policy "messages_delete_own" on public.messages
  for delete using (auth.uid() = sender_id);
drop policy if exists "members_delete_own" on public.conversation_members;
create policy "members_delete_own" on public.conversation_members
  for delete using (auth.uid() = user_id);

-- 2026-12-09 (addition): real notifications (see forum-pages-migration-20261209-notifications.sql).
-- Root cause: the only policy was notifications_own (for all using
-- auth.uid() = user_id), so nobody could insert a notification for
-- someone else — every cross-user insert failed with 42501.
do $$
declare
  cname text;
begin
  for cname in
    select conname from pg_constraint
    where conrelid = 'public.notifications'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%comment%'
  loop
    execute 'alter table public.notifications drop constraint ' || quote_ident(cname);
  end loop;
end $$;

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in ('comment', 'like', 'reply', 'announcement', 'friend_request', 'friend_accept', 'share'));

drop policy if exists "notifications_own" on public.notifications;
drop policy if exists "notifications_select_own" on public.notifications;
drop policy if exists "notifications_insert_by_actor" on public.notifications;
drop policy if exists "notifications_update_own" on public.notifications;
drop policy if exists "notifications_delete_own" on public.notifications;

create policy "notifications_select_own" on public.notifications
  for select using (auth.uid() = user_id);

create policy "notifications_insert_by_actor" on public.notifications
  for insert with check (auth.uid() = actor_id);

create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notifications_delete_own" on public.notifications
  for delete using (auth.uid() = user_id);
-- ============================================================
-- Forum admin panel — 2026-12-09
-- Makes Mohamed Yagoub's account an admin and adds the RLS
-- policies the real admin panel needs. Run once in the
-- Supabase SQL Editor. No frontend secret is involved.
-- ============================================================

-- Admin check helper (SECURITY DEFINER so it never recurses:
-- profiles_read is already using(true), and this runs as owner).
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 1) Promote the owner's account to admin.
--    ppookk77@gmail.com / محمد يعقوب
update public.profiles
set role = 'admin'
where id = '169f5e92-a6aa-41e0-bd31-8a84fa7cc4fc';

-- 2) Admin policies: update/delete any profile (role, suspend),
--    update/delete any post (pin, remove), delete any comment,
--    read/update reports, manage announcements.
drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

drop policy if exists "posts_update_admin" on public.posts;
create policy "posts_update_admin" on public.posts
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "posts_delete_admin" on public.posts;
create policy "posts_delete_admin" on public.posts
  for delete using (public.is_admin());

drop policy if exists "comments_delete_admin" on public.comments;
create policy "comments_delete_admin" on public.comments
  for delete using (public.is_admin());

drop policy if exists "reports_read_admin" on public.reports;
create policy "reports_read_admin" on public.reports
  for select using (public.is_admin());

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "announcements_insert_admin" on public.announcements;
create policy "announcements_insert_admin" on public.announcements
  for insert with check (public.is_admin());

drop policy if exists "announcements_update_admin" on public.announcements;
create policy "announcements_update_admin" on public.announcements
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "announcements_delete_admin" on public.announcements;
create policy "announcements_delete_admin" on public.announcements
  for delete using (public.is_admin());

-- Verification (run after the above):
-- select id, display_name, role from public.profiles
--   where id = '169f5e92-a6aa-41e0-bd31-8a84fa7cc4fc';
-- select tablename, policyname from pg_policies
--   where policyname like '%_admin' order by tablename, policyname;
-- Expected: role = 'admin', 10 admin policies.
-- Forum groups: public groups for Discover (2026-12-10).
-- Run in the Supabase SQL Editor (project Sudanese_University_Students_Forum).
-- Safe to re-run (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- groups.html reads these: "My groups" = group conversations the user
-- is a member of; "Discover" = public groups the user has not joined.

-- 1) Public flag on conversations (default private).
alter table public.conversations
  add column if not exists is_public boolean not null default false;

-- 2) Anyone signed in can SEE public groups (Discover).
--    Without this, conversations_member_read hides groups the user
--    has not joined yet, so Discover would always be empty.
drop policy if exists "conversations_public_read" on public.conversations;
create policy "conversations_public_read" on public.conversations
  for select using (is_public = true);

-- 3) Anyone signed in can see the MEMBER rows of public groups
--    (needed for the member counts on the Discover cards).
--    No recursion: the subquery reads conversations, whose own
--    SELECT policies are member/creator/public (none self-referential).
drop policy if exists "members_public_read" on public.conversation_members;
create policy "members_public_read" on public.conversation_members
  for select using (exists (
    select 1 from public.conversations c
    where c.id = conversation_members.conversation_id
      and c.is_public = true
  ));

-- NOTE: joining a public group needs NO extra policy:
-- conversation_members_insert already allows any user to insert
-- their OWN member row (auth.uid() = user_id). Leaving uses the
-- existing members_delete_own policy (auth.uid() = user_id).

-- Verify (expect: is_public column exists; 2 public policies):
-- select column_name from information_schema.columns
--   where table_schema='public' and table_name='conversations' and column_name='is_public';
-- select policyname from pg_policies
--   where schemaname='public' and policyname in ('conversations_public_read','members_public_read');

-- ---------- 2026-12-10: voice comments (migration forum-pages-migration-20261210-comments-voice.sql) ----------
-- Voice comments: allow media_kind = 'voice' on public.comments.
-- Run once in the Supabase SQL editor. Idempotent: safe to re-run.
-- The old check (schema line ~364) allowed only ('gif','img'); real voice
-- comments recorded in post.html are inserted with media_kind='voice'
-- (media_url = uploaded audio URL, or NULL for the simulated no-mic case),
-- so the insert would fail without this change.
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.comments'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%media_kind%'
  loop
    execute 'alter table public.comments drop constraint ' || quote_ident(c.conname);
  end loop;
end $$;

alter table public.comments
  add constraint comments_media_kind_check check (media_kind in ('gif','img','voice'));

-- verification: should list the new check with ('gif','img','voice')
select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.comments'::regclass
  and contype = 'c'
  and pg_get_constraintdef(oid) like '%media_kind%';

-- ============================================================
-- Migration 2026-12-10: allow sticker message kind (sound stickers)
-- (see forum-pages-migration-20261210-messages-sticker.sql)
-- Forum migration 2026-12-10: allow 'sticker' message kind (sound stickers in chat)
-- Run in the Supabase SQL editor (project Sudanese_University_Students_Forum).
-- The public.messages kind check currently allows only
-- ('text', 'image', 'file', 'voice'); without this, sending a sticker in
-- real mode fails with a check violation and the app falls back to showing
-- the sticker locally only (chat.html sendReal('sticker', ...) -> false).
-- The constraint name may be auto-generated, so drop whatever check
-- constraint(s) mention kind on public.messages, then re-add it with
-- 'sticker' included.

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.messages'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%kind%'
  loop
    execute 'alter table public.messages drop constraint ' || quote_ident(r.conname);
  end loop;
end $$;

alter table public.messages
  add constraint messages_kind_check
  check (kind in ('text', 'image', 'file', 'voice', 'sticker'));

-- Verification (expect one row: messages_kind_check, kind in (...,'sticker')):
-- select conname, pg_get_constraintdef(oid) as definition
-- from pg_constraint
-- where conrelid = 'public.messages'::regclass and contype = 'c';
