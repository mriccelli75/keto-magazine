-- Sites disagree on what schema.org nutrition.carbohydrateContent means.
-- Some publish net carbs there, others publish total carbs and a separate fiberContent.
-- The scraper uses this flag to compute recipes.net_carbs_g:
--   carbs_are_net = true  -> net = carbohydrateContent
--   carbs_are_net = false -> net = carbohydrateContent - coalesce(fiberContent, 0)
-- Checked against the net-carb figure printed on each site's recipe pages (2026-12-09).

alter table sources
  add column carbs_are_net boolean not null default false;

comment on column sources.carbs_are_net is
  'True if the site''s JSON-LD carbohydrateContent is already net carbs; false if it is total carbs (subtract fiberContent).';
