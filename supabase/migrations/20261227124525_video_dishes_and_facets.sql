-- Dish and protein tags for videos, and the counts behind the /videos filters.
--
-- Same rules as recipes (20261215160632): both columns are generated from the title by
-- title_dishes and title_proteins, so every existing video is tagged by this migration, new
-- ones as they are inserted, and a refreshed title re-tags itself.

alter table videos
  add column proteins protein[] not null generated always as (public.title_proteins(title)) stored,
  add column dishes   dish[]    not null generated always as (public.title_dishes(title)) stored;

create index videos_dishes_idx on videos using gin (dishes);

-- How many visible videos each meal, dish and cuisine has, so the page only offers filters with
-- enough videos behind them. Security invoker: RLS still hides hidden videos from the public.
create function public.video_facets()
returns table (facet text, value text, videos int)
language sql
stable
security invoker
set search_path = ''
as $$
  select 'meal', m::text, count(*)::int from public.videos v, unnest(v.meal_types) m where not v.hidden group by m
  union all
  select 'dish', d::text, count(*)::int from public.videos v, unnest(v.dishes) d where not v.hidden group by d
  union all
  select 'cuisine', v.cuisine::text, count(*)::int from public.videos v where not v.hidden group by v.cuisine
$$;

revoke execute on function public.video_facets() from public;
grant execute on function public.video_facets() to anon, authenticated, service_role;

-- The new columns are covered by the existing videos grants (public read through RLS).
