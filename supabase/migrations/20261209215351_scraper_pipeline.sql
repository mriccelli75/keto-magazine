-- Phase 5: what the daily scrapers need (PLAN.md §6).
--
-- * sources.last_scraped_at: enforces "each site at most once a day". scrape-blogs claims one
--   source per call through claim_blog_source(), so a call fits the Edge Function time limit.
-- * scraped_urls: every URL we have spent a Firecrawl credit on, recipe or not, so we don't pay
--   for the same non-recipe page twice and can skip URLs seen in the last 7 days.
-- * rank_content(): the ranking from PLAN.md §5, including the freshness bonus.
-- * feature_cover(): picks today's cover story unless one is pinned.
--
-- All of it is for the service role only. The functions are revoked from public, anon and
-- authenticated because Postgres lets every role execute new functions by default.

-- Sources: when each blog was last scraped --------------------------------------------

alter table sources add column last_scraped_at timestamptz;

-- No grant change: the public column grant on sources (id, name, kind, base_url) doesn't
-- include the new column.

-- URLs we have scraped -----------------------------------------------------------------

create table scraped_urls (
  url             text primary key,
  source_id       uuid not null references sources (id) on delete cascade,
  status          text not null check (status in ('recipe', 'not_recipe', 'skipped', 'failed')),
  detail          text,
  last_scraped_at timestamptz not null default now()
);

create index scraped_urls_source_idx on scraped_urls (source_id, last_scraped_at desc);

alter table scraped_urls enable row level security;
-- No policies: service role only.
grant select, insert, update, delete on table scraped_urls to service_role;

-- Claim the blog source that is most overdue, at most once every 20 hours ------------------
-- 20 rather than 24 so a cron job that drifts a few minutes still runs the next morning.
-- "for update skip locked" stops two overlapping calls from claiming the same site.

create function claim_blog_source()
returns setof sources
language sql
set search_path = ''
as $$
  update public.sources s
     set last_scraped_at = now()
   where s.id = (
     select id from public.sources
      where kind = 'blog' and active and not do_not_scrape
        and (last_scraped_at is null or last_scraped_at < now() - interval '20 hours')
      order by last_scraped_at nulls first, name
      limit 1
      for update skip locked)
  returning s.*;
$$;

-- Ranking (PLAN.md §5) -------------------------------------------------------------------
-- Recipes: Bayesian average (m = 50, C = mean rating) so 5.0 from 2 reviews doesn't beat
--   4.6 from 743. Unrated recipes (Ruled.me publishes no ratings) score C - 0.2, so "Top rated"
--   leads with recipes that have actually been rated.
-- Videos: log10(views) + 2 * likes / views.
-- Both: a freshness bonus that falls to zero over 30 days (recipes from first_seen_at,
--   videos from published_at), and +0.1 for Chinese, Italian and Mexican.
-- The "where id is not null" clauses are there because Supabase rejects UPDATE without a
-- WHERE clause on API calls.

create function rank_content()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  c          numeric;
  n_recipes  int;
  n_videos   int;
begin
  select coalesce(avg(rating), 4.5) into c from public.recipes where rating is not null;

  update public.recipes r
     set score = round(
       case
         when r.rating is null or coalesce(r.review_count, 0) = 0 then c - 0.2
         else (r.review_count / (r.review_count + 50.0)) * r.rating + (50.0 / (r.review_count + 50.0)) * c
       end
       + 0.1 * greatest(0, 1 - extract(epoch from now() - r.first_seen_at) / (30 * 86400))
       + case when r.cuisine in ('chinese', 'italian', 'mexican') then 0.1 else 0 end, 4)
   where r.id is not null;
  get diagnostics n_recipes = row_count;

  update public.videos v
     set score = round((
       log(greatest(coalesce(v.view_count, 0), 1))
       + 2 * coalesce(v.like_count, 0)::numeric / greatest(coalesce(v.view_count, 0), 1)
       + 0.3 * greatest(0, 1 - extract(epoch from now() - coalesce(v.published_at, v.fetched_at)) / (30 * 86400))
       + case when v.cuisine in ('chinese', 'italian', 'mexican') then 0.1 else 0 end)::numeric, 4)
   where v.id is not null;
  get diagnostics n_videos = row_count;

  return jsonb_build_object('recipes_scored', n_recipes, 'videos_scored', n_videos);
end;
$$;

-- Today's cover story ------------------------------------------------------------------------
-- A current pinned cover always wins (set from the admin in phase 7), so do nothing then.
-- Otherwise: the best-scoring visible recipe with a photo, preferring Takeout cuisines, that
-- hasn't been the cover in the last 14 days. The previous automatic cover is ended rather than
-- deleted, so the features table doubles as a history. Returns the new cover's id, or null.

create function feature_cover()
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  pick uuid;
begin
  if exists (
    select 1 from public.features
     where slot = 'cover' and pinned
       and starts_at <= now() and (ends_at is null or ends_at > now())
  ) then
    return null;
  end if;

  select r.id into pick
    from public.recipes r
   where not r.hidden and r.image_url is not null
     and not exists (
       select 1 from public.features f
        where f.slot = 'cover' and f.item_type = 'recipe' and f.item_id = r.id
          and f.starts_at > now() - interval '14 days')
   order by (r.cuisine in ('chinese', 'italian', 'mexican')) desc, r.score desc nulls last
   limit 1;

  if pick is null then
    return null;
  end if;

  update public.features
     set ends_at = now()
   where slot = 'cover' and not pinned and (ends_at is null or ends_at > now());

  insert into public.features (slot, item_type, item_id) values ('cover', 'recipe', pick);
  return pick;
end;
$$;

-- Service role only ----------------------------------------------------------------------------

revoke execute on function claim_blog_source() from public, anon, authenticated;
revoke execute on function rank_content()      from public, anon, authenticated;
revoke execute on function feature_cover()     from public, anon, authenticated;
grant  execute on function claim_blog_source() to service_role;
grant  execute on function rank_content()      to service_role;
grant  execute on function feature_cover()     to service_role;
