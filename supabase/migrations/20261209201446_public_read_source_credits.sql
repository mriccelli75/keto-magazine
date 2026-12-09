-- Let the public read the credit fields of active sources, so recipe cards and
-- the about page can name the site each recipe comes from.
--
-- Column grants keep the operational flags private: active, do_not_scrape,
-- carbs_are_net, youtube_channel_id and created_at stay service-role only.
-- The RLS policy limits rows to active sources.

grant select (id, name, kind, base_url) on table sources to anon, authenticated;

create policy "public read active source credits" on sources
  for select to anon, authenticated
  using (active);
