-- Site search: Postgres full-text search over recipes, articles and videos.
--
-- Each table gets a stored, generated `search` tsvector (title weighted highest) and a GIN index.
-- Three functions return ranked results for the /search page. They run as the caller
-- (security invoker), so the existing RLS policies still hide hidden recipes and videos and
-- draft articles from anon. They also filter those rows explicitly, so a service_role caller
-- gets the same public results.
--
-- No new tables and no RLS policy changes.

-- Document builders -----------------------------------------------------------------
-- A generated column needs an immutable expression. Casting an enum to text and
-- array_to_string are only stable, so these wrappers are declared immutable: an enum
-- label or a row's tags never change what an existing value means.

create function public.recipe_search_doc(title text, cuisine public.cuisine, author text, summary text)
returns tsvector
language sql
immutable
set search_path = ''
as $$
  select setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A')
      || setweight(to_tsvector('english'::regconfig, coalesce(cuisine::text, '') || ' ' || coalesce(author, '')), 'B')
      || setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'C')
$$;

create function public.article_search_doc(title text, dek text, tags text[], body_md text)
returns tsvector
language sql
immutable
set search_path = ''
as $$
  select setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A')
      || setweight(to_tsvector('english'::regconfig, coalesce(dek, '') || ' ' || coalesce(array_to_string(tags, ' '), '')), 'B')
      || setweight(to_tsvector('english'::regconfig, coalesce(body_md, '')), 'C')
$$;

create function public.video_search_doc(title text, channel_title text, cuisine public.cuisine)
returns tsvector
language sql
immutable
set search_path = ''
as $$
  select setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A')
      || setweight(to_tsvector('english'::regconfig, coalesce(channel_title, '') || ' ' || coalesce(cuisine::text, '')), 'B')
$$;

alter table public.recipes
  add column search tsvector generated always as (public.recipe_search_doc(title, cuisine, author, summary)) stored;
alter table public.articles
  add column search tsvector generated always as (public.article_search_doc(title, dek, tags, body_md)) stored;
alter table public.videos
  add column search tsvector generated always as (public.video_search_doc(title, channel_title, cuisine)) stored;

create index recipes_search_idx  on public.recipes  using gin (search);
create index articles_search_idx on public.articles using gin (search);
create index videos_search_idx   on public.videos   using gin (search);

-- Query builder -------------------------------------------------------------------------
-- Reader input becomes words of letters and digits only, so nothing reaches to_tsquery's
-- syntax. Every word must match (AND). The last word also matches as a prefix, so
-- "carbon" finds "carbonara". Input with no usable words gives null, which matches nothing.

create function public.site_search_query(q text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  with words as (
    select array_remove(
      regexp_split_to_array(
        btrim(regexp_replace(lower(left(coalesce(q, ''), 80)), '[^[:alnum:]]+', ' ', 'g')),
        ' '
      ),
      ''
    ) as w
  )
  select case
    when cardinality(w) = 0 then null
    else to_tsquery('english'::regconfig, array_to_string(w[1:cardinality(w) - 1] || (w[cardinality(w)] || ':*'), ' & '))
  end
  from words
$$;

-- Search functions ---------------------------------------------------------------------
-- Ranked by text relevance, then by the ranker's score (which already boosts favourite
-- cuisines). The columns match what the recipe card, article list and video card need.

create function public.search_recipes(q text, max_results int default 24)
returns table (
  id uuid,
  slug text,
  title text,
  image_url text,
  net_carbs_g numeric,
  rating numeric,
  review_count int,
  total_time_min int,
  cuisine public.cuisine,
  meal_types public.meal_type[],
  source_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select r.id, r.slug, r.title, r.image_url, r.net_carbs_g, r.rating, r.review_count,
         r.total_time_min, r.cuisine, r.meal_types, s.name
  from public.recipes r
  left join public.sources s on s.id = r.source_id
  cross join (select public.site_search_query(q) as tq) query
  where not r.hidden
    and r.search @@ query.tq
  order by ts_rank(r.search, query.tq) desc, r.score desc nulls last, r.id
  limit least(greatest(coalesce(max_results, 24), 1), 48)
$$;

create function public.search_articles(q text, max_results int default 6)
returns table (
  id uuid,
  slug text,
  title text,
  dek text,
  hero_image text,
  tags text[],
  published_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select a.id, a.slug, a.title, a.dek, a.hero_image, a.tags, a.published_at
  from public.articles a
  cross join (select public.site_search_query(q) as tq) query
  where a.status = 'published'
    and a.search @@ query.tq
  order by ts_rank(a.search, query.tq) desc, a.published_at desc nulls last, a.id
  limit least(greatest(coalesce(max_results, 6), 1), 24)
$$;

create function public.search_videos(q text, max_results int default 6)
returns table (
  id uuid,
  youtube_id text,
  title text,
  thumbnail_url text,
  channel_title text,
  view_count bigint,
  published_at timestamptz,
  cuisine public.cuisine
)
language sql
stable
security invoker
set search_path = ''
as $$
  select v.id, v.youtube_id, v.title, v.thumbnail_url, v.channel_title, v.view_count,
         v.published_at, v.cuisine
  from public.videos v
  cross join (select public.site_search_query(q) as tq) query
  where not v.hidden
    and v.search @@ query.tq
  order by ts_rank(v.search, query.tq) desc, v.score desc nulls last, v.id
  limit least(greatest(coalesce(max_results, 6), 1), 24)
$$;

-- Grants ---------------------------------------------------------------------------------
-- Functions are executable by PUBLIC by default; make the grants explicit instead.

revoke execute on function public.recipe_search_doc(text, public.cuisine, text, text) from public;
revoke execute on function public.article_search_doc(text, text, text[], text)       from public;
revoke execute on function public.video_search_doc(text, text, public.cuisine)       from public;
revoke execute on function public.site_search_query(text)                            from public;
revoke execute on function public.search_recipes(text, int)                          from public;
revoke execute on function public.search_articles(text, int)                         from public;
revoke execute on function public.search_videos(text, int)                           from public;

-- The doc builders run when service_role writes rows (generated columns).
grant execute on function public.recipe_search_doc(text, public.cuisine, text, text) to service_role;
grant execute on function public.article_search_doc(text, text, text[], text)       to service_role;
grant execute on function public.video_search_doc(text, text, public.cuisine)       to service_role;

-- The search functions call site_search_query as the caller, so it needs the same grants.
grant execute on function public.site_search_query(text)    to anon, authenticated, service_role;
grant execute on function public.search_recipes(text, int)  to anon, authenticated, service_role;
grant execute on function public.search_articles(text, int) to anon, authenticated, service_role;
grant execute on function public.search_videos(text, int)   to anon, authenticated, service_role;
