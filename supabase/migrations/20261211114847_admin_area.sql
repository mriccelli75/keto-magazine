-- Phase 7: the admin area (PLAN.md §8).
--
-- Admin writes go through Nuxt server routes (server/api/admin/*). Each route checks that the
-- signed-in user is listed here, then writes with the service role. So this table is never
-- readable by anon or authenticated, and no existing RLS policy changes.
--
-- Add an admin (after creating the user in Supabase Auth):
--   insert into admins (user_id) select id from auth.users where email = '<email>';

create table admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table admins enable row level security;
-- No policies: only the service role (which bypasses RLS) may touch it.
revoke all on table admins from anon, authenticated;
grant select, insert, update, delete on table admins to service_role;

-- Article photos. Public read so <img> tags and link previews can load them. No storage.objects
-- policies: uploads happen only in server/api/admin/uploads with the service role, which checks
-- the file's real type and size first. The bucket limits are a second line of defence.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
