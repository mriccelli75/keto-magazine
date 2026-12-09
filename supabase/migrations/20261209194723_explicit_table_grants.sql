-- Explicit table privileges for the Data API roles.
--
-- The hosted project does not grant anything on new tables to anon, authenticated
-- or service_role, while the local stack grants everything to all three. Make both
-- match by stating exactly what each role gets. RLS policies then filter rows.
--
--   anon, authenticated: read only, and only on the public tables
--   service_role:        full access (server routes and Edge Functions only)
--
-- Every new table needs its own grants in the migration that creates it.

revoke all on table sources, recipes, videos, articles, features, scrape_runs
  from anon, authenticated;

grant select on table recipes, videos, articles, features
  to anon, authenticated;

grant select, insert, update, delete on table sources, recipes, videos, articles, features, scrape_runs
  to service_role;
