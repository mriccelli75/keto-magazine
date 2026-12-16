-- Today's cover story comes from newly scraped recipes, not the back catalogue.
--
-- A current pinned cover always wins, so do nothing then. Otherwise the candidates are visible
-- recipes with a photo and net carbs that have never been the cover:
--   1. found by this morning's scrape (first_seen_at in the last 26 hours), Takeout cuisines
--      first, then by score;
--   2. if there are none, the newest one found in the past 7 days;
--   3. if there are still none, the current cover stays as it is.
-- "New" means new to this site (first_seen_at), not the date the blog published it.
-- The previous automatic cover is ended rather than deleted, so features stays a history.
-- Returns the new cover's id, or null when nothing changed.

create or replace function feature_cover()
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

  with candidates as (
    select r.id, r.cuisine, r.score, r.first_seen_at
      from public.recipes r
     where not r.hidden
       and r.image_url is not null
       and r.net_carbs_g is not null
       and r.first_seen_at > now() - interval '7 days'
       and not exists (
         select 1 from public.features f
          where f.slot = 'cover' and f.item_type = 'recipe' and f.item_id = r.id)
  )
  select c.id into pick
    from candidates c
   order by (c.first_seen_at > now() - interval '26 hours') desc,
            -- Today's finds: Takeout cuisines first, then score.
            case when c.first_seen_at > now() - interval '26 hours'
                 then (c.cuisine in ('chinese', 'italian', 'mexican')) end desc nulls last,
            case when c.first_seen_at > now() - interval '26 hours' then c.score end desc nulls last,
            -- Fallback from the past week: newest first.
            c.first_seen_at desc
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

-- create or replace keeps the existing privileges, but state them so this file stands alone.
revoke execute on function feature_cover() from public, anon, authenticated;
grant  execute on function feature_cover() to service_role;
