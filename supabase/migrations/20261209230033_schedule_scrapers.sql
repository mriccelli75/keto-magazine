-- Phase 6: run the scrapers every morning (PLAN.md §6.4), and a view to check they worked.
--
-- pg_cron starts each job; pg_net makes the HTTP call to the Edge Function. The function URL and
-- the shared secret live in Supabase Vault, never in this file:
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--   select vault.create_secret('<CRON_SECRET from .env>', 'cron_secret');
-- Until both exist, the jobs log a notice and do nothing, so a fresh local database is safe.
--
-- Times are UTC. scrape-blogs handles one blog per call, so it runs five times, five minutes
-- apart: four active blogs plus one spare in case a call is slow. Each call takes about a minute.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- A schema the Data API doesn't expose, for plumbing only.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.invoke_scraper(fn text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  base   text;
  secret text;
begin
  if fn not in ('scrape-blogs', 'fetch-youtube', 'rank-and-feature') then
    raise exception 'Unknown scraper: %', fn;
  end if;

  select decrypted_secret into base   from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret';
  if base is null or secret is null then
    raise notice 'Vault secrets project_url and cron_secret are not set, so % was skipped', fn;
    return null;
  end if;

  -- The functions take up to ~60 s; the default pg_net timeout is 5 s.
  return net.http_post(
    url := rtrim(base, '/') || '/functions/v1/' || fn,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
end;
$$;

revoke execute on function private.invoke_scraper(text) from public, anon, authenticated;

-- cron.schedule replaces a job with the same name, so re-running this is safe.
select cron.schedule('scrape-blogs',     '0-20/5 6 * * *', $$select private.invoke_scraper('scrape-blogs')$$);
select cron.schedule('fetch-youtube',    '25 6 * * *',     $$select private.invoke_scraper('fetch-youtube')$$);
select cron.schedule('rank-and-feature', '40 6 * * *',     $$select private.invoke_scraper('rank-and-feature')$$);

-- Keep the logs from growing forever.
select cron.schedule('purge-old-logs', '0 5 * * 0', $$
  delete from cron.job_run_details where end_time < now() - interval '30 days';
  delete from public.scrape_runs where started_at < now() - interval '90 days';
$$);

-- Scrape health ------------------------------------------------------------------------------
-- One row per run over the last 14 days. "crashed" means the run never finished, usually a
-- timeout. Read it in Studio, or with:
--   supabase db query --remote --read-only "select * from scrape_health"
-- The admin area (phase 7) will show it. Service role only, like scrape_runs itself.

create view scrape_health
with (security_invoker = true)
as
select
  job,
  started_at,
  round(extract(epoch from finished_at - started_at)) as seconds,
  items_found,
  items_upserted,
  case
    when finished_at is null and started_at < now() - interval '10 minutes' then 'crashed'
    when finished_at is null then 'running'
    when errors is null then 'ok'
    else 'errors'
  end as status,
  coalesce(jsonb_array_length(errors), 0) as error_count,
  errors -> 0 ->> 'message' as first_error
from scrape_runs
where started_at > now() - interval '14 days'
order by started_at desc;

revoke all on table scrape_health from public, anon, authenticated;
grant select on table scrape_health to service_role;
