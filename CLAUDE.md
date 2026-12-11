# CLAUDE.md: keto-mag

An editorial, magazine-style website for keto recipes and lifestyle articles. Content is a mix of my own articles and recipes plus curated, link-out picks of the top-rated keto recipes and YouTube videos. A daily scraper collects those picks. The full build plan is in `PLAN.md`.

## Stack
- **Frontend:** Nuxt 4 (Vue 3, Composition API, `<script setup lang="ts">`), Tailwind CSS v4, @nuxt/image, @nuxt/fonts
- **Backend:** Supabase (Postgres + RLS, Auth, Storage, Edge Functions in Deno/TypeScript, pg_cron)
- **Data sources:** Firecrawl for blogs, YouTube Data API v3 for videos (never scrape YouTube)
- **Hosting:** Vercel, with ISR via `routeRules`
- **Package manager:** pnpm

## Commands
- `pnpm dev`: run the site locally
- `supabase start` / `supabase stop`: local Supabase (needs Docker)
- `supabase migration new <name>`: every schema change is a migration, never edit the remote DB by hand
- `supabase db reset`: rebuild the local DB from migrations and seed
- `supabase db push`: apply migrations to the remote project. **Ask me before running this.**
- `pnpm gen:types`: run after every migration. Writes `types/database.types.ts` and the copy Edge Functions import from `supabase/functions/_shared/`
- `pnpm functions:serve`: run the Edge Functions locally (reads `.env`). Call them with `curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:54321/functions/v1/<name>`
- `pnpm test`: unit tests for the shared calculator maths and share links (`tests/`)
- `pnpm functions:check`: type-check, lint and test the Edge Functions (needs Deno: `brew install deno`)

## Taste: what I like
- **Modern, clean websites.** Lots of white space, strong photography, confident type, clear hierarchy. It should feel like a good food magazine, not a blog template.
- Simple navigation. Readers should be able to get to a recipe in one or two clicks.
- Food I love, which should get editorial priority (cover slots, the "Takeout, Made Keto" column, and a ranking boost):
  - **Chinese food:** fried rice, lo mein, kung pao, egg roll in a bowl, orange chicken
  - **Italian food:** especially **pizza** and **pasta** (alfredo, lasagna, carbonara, pizza crusts)
  - **Mexican food** and **Chipotle**: burrito bowls, carnitas, barbacoa, tacos, enchiladas, guac
- Recipes that show **net carbs** clearly and up front.

## Taste: what I don't like
- Cluttered pages, pop-ups, autoplay video, and walls of ads.
- Generic template looks: identical rounded cards with soft grey shadows everywhere, gradient blobs, cream and terracotta palettes, ALL-CAPS labels above every heading, fade-in animations on every section.
- Recipe pages where you scroll through a life story before the recipe. Lead with the food.
- Tiny low-contrast text.
- Overly clever copy. Say plainly what things are.

## Design rules
- **Always use the `frontend-design` skill** before building or restyling any page or component.
- Design tokens (palette, type, layout) live in `PLAN.md` §7.3 and in `app/assets/css/main.css`. Use the tokens; don't invent new colours inline.
- The net-carb badge is the signature visual element. Keep everything else restrained.
- Must be responsive down to 360px, show visible keyboard focus, respect `prefers-reduced-motion`, and meet WCAG AA contrast.
- Use sentence case for headings and buttons. Buttons say exactly what they do ("Get the recipe", "Save recipe").

## Content and legal rules (important)
- **Never store or display another site's full recipe text (ingredients or instructions) or copy their writing.** For external recipes, store metadata only (title, URL, author, rating, review count, net carbs, time, meal type, cuisine). Show a summary written in our own words, plus a clear credit and a link to the source.
- Use the official YouTube embed for videos.
- Respect `robots.txt` and each source's `do_not_scrape` flag. Scrape each site at most once a day.
- My own articles and recipes in `articles` are stored and shown in full.

## Code conventions
- TypeScript everywhere. Use generated Supabase types (`Database`) and avoid `any`.
- Composables in `app/composables/` (`useRecipes`, `useFeatured`, ...). Keep data fetching out of components.
- Public reads use the anon key and rely on RLS. **The service-role key is only used in `server/` routes and Edge Functions, never in client code.**
- Never commit `.env`. Keep `.env.example` up to date.
- Admin writes go only through `server/api/admin/*`, and every route calls `requireAdmin(event)` first (`server/utils/admin.ts`). Validate input with `shared/utils/admin.ts`. Admin pages use `layout: 'admin'` and `middleware: 'admin'` and are client-rendered (`ssr: false`).
- Admins are rows in the `admins` table. New signups are off: create the user in Supabase Auth, then `insert into admins (user_id) select id from auth.users where email = '...'`.
- The carb calculator calls USDA FoodData Central only through `server/api/foods/*` with `NUXT_FDC_API_KEY` (server-only runtime config). Never call FDC from the browser.
- Every new table gets RLS enabled and explicit grants in the same migration: `select` to `anon, authenticated` only if the public may read it, and `select, insert, update, delete` to `service_role`. The hosted project grants nothing by default but the local stack grants everything, so a missing grant passes locally and fails in production.
- Prefer small, focused components. Use Tailwind utility classes, and extract a component rather than a long `@apply`.

## Workflow
- Work on feature branches and open a PR to `main`. Vercel deploys previews.
- Ask before: `supabase db push`, deleting data, changing RLS policies, or pushing to `main`.
- Run `/security-review` before merging anything that touches auth, RLS or server routes.
- When a task is done, say what changed and how I can check it in the browser.
