-- Initial schema for keto-mag (PLAN.md §5).
-- External recipes are stored as metadata only (title, URL, credit, ratings, macros).
-- Never store another site's ingredients, instructions or writing here.

-- Enums ----------------------------------------------------------------------

create type meal_type as enum ('breakfast', 'lunch', 'snack', 'dinner', 'dessert');
create type cuisine   as enum ('chinese', 'italian', 'mexican', 'american', 'mediterranean', 'asian', 'other');

-- Sources: the blogs and YouTube channels we pull from --------------------------

create table sources (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null,
  kind               text not null check (kind in ('blog', 'youtube')),
  base_url           text not null,
  youtube_channel_id text,
  active             boolean not null default true,
  do_not_scrape      boolean not null default false,
  created_at         timestamptz not null default now()
);

-- Recipes: external recipes, metadata plus link-out ------------------------------

create table recipes (
  id             uuid primary key default gen_random_uuid(),
  source_id      uuid references sources (id) on delete cascade,
  url            text unique not null,
  title          text not null,
  slug           text unique not null,
  summary        text,                       -- written in our own words, never copied
  image_url      text,
  author         text,
  meal_types     meal_type[] not null default '{}',
  cuisine        cuisine not null default 'other',
  rating         numeric(3, 2),              -- from JSON-LD aggregateRating
  review_count   int not null default 0,
  net_carbs_g    numeric(5, 1),
  total_time_min int,
  published_at   timestamptz,
  score          numeric,                    -- computed by the ranker
  hidden         boolean not null default false,
  first_seen_at  timestamptz not null default now(),
  last_seen_at   timestamptz not null default now()
);

create index recipes_score_idx      on recipes (score desc nulls last) where not hidden;
create index recipes_meal_types_idx on recipes using gin (meal_types);
create index recipes_cuisine_idx    on recipes (cuisine);
create index recipes_source_idx     on recipes (source_id);

-- Videos: pulled from the YouTube Data API ---------------------------------------

create table videos (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid references sources (id) on delete cascade,
  youtube_id    text unique not null,
  title         text not null,
  thumbnail_url text,
  channel_title text,
  meal_types    meal_type[] not null default '{}',
  cuisine       cuisine not null default 'other',
  view_count    bigint,
  like_count    bigint,
  published_at  timestamptz,
  score         numeric,
  hidden        boolean not null default false,
  fetched_at    timestamptz not null default now()
);

create index videos_score_idx  on videos (score desc nulls last) where not hidden;
create index videos_source_idx on videos (source_id);

-- Articles: our own editorial content, stored in full ------------------------------

create table articles (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  dek          text,                         -- subtitle / standfirst
  body_md      text not null,
  hero_image   text,
  tags         text[] not null default '{}',
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id    uuid references auth.users (id) on delete set null
);

create index articles_published_idx on articles (published_at desc) where status = 'published';

-- Features: what is on the cover today -----------------------------------------------

create table features (
  id        uuid primary key default gen_random_uuid(),
  slot      text not null,                   -- 'cover', 'breakfast', 'video', 'takeout', ...
  item_type text not null check (item_type in ('recipe', 'video', 'article')),
  item_id   uuid not null,
  pinned    boolean not null default false,  -- a manual pin beats the ranker
  starts_at timestamptz not null default now(),
  ends_at   timestamptz
);

create index features_slot_idx on features (slot, starts_at desc);

-- Scrape runs: one row per scraper job run -------------------------------------------

create table scrape_runs (
  id             uuid primary key default gen_random_uuid(),
  job            text,
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  items_found    int,
  items_upserted int,
  errors         jsonb
);

-- Row Level Security --------------------------------------------------------------------
-- The public (anon) can read visible or published content. Nothing else is
-- readable or writable without the service role, which bypasses RLS and is used
-- only in server routes and Edge Functions. sources and scrape_runs have no
-- public policies, so they are service-role only.

alter table sources     enable row level security;
alter table recipes     enable row level security;
alter table videos      enable row level security;
alter table articles    enable row level security;
alter table features    enable row level security;
alter table scrape_runs enable row level security;

create policy "public read recipes"  on recipes  for select to anon, authenticated using (not hidden);
create policy "public read videos"   on videos   for select to anon, authenticated using (not hidden);
create policy "public read articles" on articles for select to anon, authenticated using (status = 'published');
create policy "public read features" on features for select to anon, authenticated
  using (starts_at <= now() and (ends_at is null or ends_at > now()));
