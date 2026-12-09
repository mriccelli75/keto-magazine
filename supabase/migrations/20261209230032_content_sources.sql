-- The content sources from PLAN.md §1, as configuration that every database needs (the live
-- project had none, so the daily scrapers would have had nothing to do). Moved here from
-- seed.sql. Re-running is harmless: rows are matched on (kind, name).
--
-- Wholesome Yum and All Day I Dream About Food stay switched off: the first is behind a
-- Cloudflare bot wall, the second's robots.txt blocks AI crawlers. Kept so we remember why,
-- and so they can be switched on if the owners give permission.

alter table sources add constraint sources_kind_name_key unique (kind, name);

insert into sources (name, kind, base_url, active, do_not_scrape, carbs_are_net) values
  ('Diet Doctor',                'blog', 'https://www.dietdoctor.com',        true,  false, true),
  ('KetoConnect',                'blog', 'https://www.ketoconnect.net',       true,  false, false),
  ('Low Carb Yum',               'blog', 'https://lowcarbyum.com',            true,  false, false),
  ('Ruled.me',                   'blog', 'https://www.ruled.me',              true,  false, true),
  ('Wholesome Yum',              'blog', 'https://www.wholesomeyum.com',      false, true,  false),
  ('All Day I Dream About Food', 'blog', 'https://alldayidreamaboutfood.com', false, true,  false)
on conflict (kind, name) do nothing;

-- YouTube channel ids were looked up with the YouTube Data API on 2026-12-09. Headbanger's
-- Kitchen posts its keto recipes on @hkketorecipes. KetoConnect's channel also posts family
-- vlogs, which fetch-youtube filters out.
insert into sources (name, kind, base_url, youtube_channel_id) values
  ('Headbanger''s Kitchen',    'youtube', 'https://www.youtube.com/@hkketorecipes',        'UCZ9rtgneFVp0wiQWQedaShw'),
  ('KetoConnect',              'youtube', 'https://www.youtube.com/@ketoconnect',          'UCzRYivTpUQ0r2qPPjfLoQiA'),
  ('Low Carb Love',            'youtube', 'https://www.youtube.com/@lowcarblove',          'UCFVmPjPhx-XT6-ZVa9Tkuuw'),
  ('Highfalutin'' Low Carb',   'youtube', 'https://www.youtube.com/@highfalutinlowcarb',   'UCHhMFg6MNHc-VeqRHBghIJA'),
  ('Victoria''s Keto Kitchen', 'youtube', 'https://www.youtube.com/@victoriasketokitchen', 'UCpbqshaWneV_TMVPVQa6Mpw')
on conflict (kind, name) do nothing;
