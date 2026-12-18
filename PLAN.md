# Keto Magazine: Build Plan

A modern, editorial-style magazine for keto recipes and lifestyle articles. Every day, a scraper collects the top-rated keto recipes and videos from the web. The site curates them into a magazine with a featured story, category sections and original articles.

**Stack:** Nuxt 4 (frontend) · Supabase (Postgres, Auth, Storage, Edge Functions, Cron) · Firecrawl (web scraping) · YouTube Data API v3 (videos) · Vercel or Netlify (hosting) · GitHub (repo + CI)

Working name used below: `keto-mag`. Rename it to suit.

---

## 0. Ground rules for scraped content (read first)

This affects the database design, so it comes first.

- **Don't republish other bloggers' recipes in full.** Recipe text and photos are copyrighted. Store **metadata** only: title, URL, author, rating, review count, net carbs, cook time, cuisine and meal type. Add a short summary in **your own words** and a prominent "Get the recipe at [Site]" link. This is the model Google Recipes and Pinterest use, and it keeps bloggers on your side because you send them traffic.
- **Hotlinking images:** use the source's `og:image` only as a link-out thumbnail, or better, use your own or licensed photography for featured slots. Ask bloggers for permission to feature their images. Many will say yes.
- **YouTube:** don't scrape it with Firecrawl. Use the official **YouTube Data API v3**. It's free (10,000 quota units a day), it's allowed by YouTube's terms, and it returns view and like counts. Show videos with YouTube's standard embed.
- **Respect `robots.txt`**, scrape each site at most once a day, and keep a `do_not_scrape` flag on each source so you can remove a site immediately if someone asks.
- **Original articles** (lifestyle, guides, your own recipes) are yours and stored in full.

---

## 1. Recommended content sources

### Blogs (scrape with Firecrawl)

These five were picked because they publish proper `schema.org/Recipe` JSON-LD with ratings. That makes "highest rated" something you can measure rather than guess.

| # | Site | Why it fits |
|---|------|-------------|
| 1 | **Wholesome Yum** (wholesomeyum.com) | Huge, well-tested keto library with consistent star ratings and review counts. Strong on Italian-style comfort food: lasagna, pizza crusts, alfredo. |
| 2 | **Diet Doctor** (dietdoctor.com/low-carb/keto/recipes) | The most authoritative keto source, with clean macros on every recipe. Use it for meal-type categorisation and lifestyle topics. Note: its full recipes are partly behind a membership, so link out only. |
| 3 | **All Day I Dream About Food** (alldayidreamaboutfood.com) | The best keto desserts and baking on the web. Fills your desserts and snacks sections. |
| 4 | **KetoConnect** (ketoconnect.net) | Approachable recipes for all meal types, plus a matching YouTube channel. Good for cross-linking blog posts and videos. |
| 5 | **Low Carb Yum** (lowcarbyum.com) or **Ruled.me** | Large back catalogues covering every meal type. Good volume for breakfast and lunch. |

**Fits your tastes:** look at **Low Carb Love** (Mexican keto, see YouTube below) and the Asian-inspired sections of Wholesome Yum and Diet Doctor for Chinese-style dishes like egg roll in a bowl, cauliflower fried rice and kung pao. They're good seeds for "Takeout, Made Keto" columns.

### YouTube channels (pull with the YouTube Data API)

| # | Channel | Why it fits |
|---|---------|-------------|
| 1 | **Headbanger's Kitchen** | High production quality and strong technique. Good for "featured video" slots. |
| 2 | **KetoConnect** (Matt & Megha) | Recipe tests and taste comparisons. Very consistent. |
| 3 | **Low Carb Love** (Mayra Wendolyne) | Keto Mexican food: tortillas, enchiladas, burrito bowls. A direct hit for your Chipotle and Mexican interest. |
| 4 | **Highfalutin' Low Carb** | Side-by-side tests of keto breads and pizza crusts. Fits your pizza and pasta angle. |
| 5 | **Victoria's Keto Kitchen** or **I Breathe I'm Hungry** | Everyday family meals. Good for lunch and dinner volume. |

> Before you hardcode anything, check that each site is still active and still publishes Recipe JSON-LD. Run the Firecrawl test in Step 6.3 on one URL per site. Sites change, and this list is from my knowledge, not a live crawl.

---

## 2. Skills and tools

### Accounts and API keys (you get these)
| Service | Used for | Cost |
|---|---|---|
| GitHub | Repo, Actions | Free |
| Supabase | DB, Auth, Storage, Edge Functions, Cron | Free tier is enough to start |
| Firecrawl (firecrawl.dev) | Scrape and extract blog recipes | Free tier is about 500 credits. Hobby plan once you scrape daily |
| Google Cloud → YouTube Data API v3 | Video search and stats | Free quota |
| Vercel or Netlify | Host Nuxt | Free tier |

### Local tools to install
```bash
brew install node git gh supabase/tap/supabase
```
- **Node 22 LTS**, plus `pnpm` (`npm i -g pnpm`)
- **Docker Desktop**, needed by `supabase start` for the local database
- **Deno**, optional: the Supabase CLI bundles it for Edge Functions

### Claude Code skills, plugins and MCP servers
| Name | What it's for |
|---|---|
| **frontend-design** skill | Run it before building any page or component. Gives distinctive editorial design rather than template-looking UI. Already installed. |
| **Supabase MCP server** | Lets Claude inspect your schema, run SQL and read logs. Add with `claude mcp add supabase ...`; see supabase.com/docs/guides/getting-started/mcp. Use a **dev project** and read-only mode where you can. |
| **Firecrawl MCP server** | Lets Claude test scrapes and extraction schemas live during development (`firecrawl-mcp`, needs `FIRECRAWL_API_KEY`). |
| **Nuxt docs**, optional | Context7 MCP or the Nuxt MCP, for up-to-date Nuxt 4 APIs. |
| `/init`, `/code-review`, `/security-review` | Built in. Run `/security-review` before you go live, especially on RLS policies and the service-role key. |

### Skills you'll use yourself
Vue 3 Composition API · Nuxt 4 file routing and `useAsyncData` · SQL and Postgres basics · Supabase Row Level Security · TypeScript · Tailwind CSS v4 · cron syntax · reading JSON-LD.

---

## 3. Architecture

```
          ┌──────────── daily (Supabase pg_cron, 6:00 UTC) ────────────┐
          ▼                                                             ▼
 Edge Function: scrape-blogs                          Edge Function: fetch-youtube
  └─ Firecrawl /map + /scrape (JSON-LD extract)        └─ YouTube Data API search + videos.list
          │                                                             │
          └──────────────► Supabase Postgres ◄──────────────────────────┘
                              │  recipes · videos · articles · sources
                              │  scrape_runs · featured (view)
                              ▼
                 Edge Function: rank-and-feature (after both finish)
                              │
                              ▼
                Nuxt 4 site (SSR/ISR on Vercel) ── reads via anon key + RLS
                              │
                     Admin area (/admin, Supabase Auth, you only)
                       └─ write articles, pin and unpin features, hide items
```

**Why Edge Functions and pg_cron, not GitHub Actions?** Everything stays in one place, the secrets stay in Supabase, and the scheduling is a single SQL statement. GitHub Actions on a `schedule:` trigger is a fine fallback if you'd rather run Node scripts.

---

## 4. Repo and Supabase setup (local and remote)

### 4.1 Create the Nuxt app and git repo
The project folder already exists at `~/Sites/Keto-Magazine` and holds `PLAN.md` and `CLAUDE.md`. To keep those files safe, scaffold Nuxt into a temporary subfolder and then move it up. If the installer asks whether to initialise git, answer **no**; you'll do that in the next step.
```bash
cd ~/Sites/Keto-Magazine
```
```bash
pnpm create nuxt@latest nuxt-tmp
```
```bash
rsync -a nuxt-tmp/ ./ && rm -rf nuxt-tmp
```
```bash
git init && git add . && git commit -m "Scaffold Nuxt app with plan and CLAUDE.md"
```
```bash
gh auth login
```
```bash
gh repo create keto-magazine --private --source=. --remote=origin --push
```

### 4.2 Add Nuxt modules
```bash
npx nuxi module add @nuxtjs/supabase @nuxt/image @nuxt/fonts @vueuse/nuxt
```
```bash
pnpm add -D tailwindcss @tailwindcss/vite @tailwindcss/typography
```
Optional: `@nuxtjs/seo` (sitemaps and OG images; important for a recipe site) and `@nuxt/content` if you want to write articles in Markdown files instead of in the DB.

### 4.3 Supabase: local first
```bash
supabase init
```
```bash
supabase start
```
`supabase start` prints a local API URL, an anon key and a service-role key. Studio runs at http://localhost:54323.

Create `.env` (git-ignored):
```
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_KEY=<local anon key>
SUPABASE_SERVICE_KEY=<local service role key>   # server and functions only, never in client code
FIRECRAWL_API_KEY=fc-...
YOUTUBE_API_KEY=...
```
Commit a `.env.example` containing the same keys with empty values.

### 4.4 Supabase: remote project
1. Create a project at supabase.com. Pick the region closest to your readers and save the DB password in a password manager.
2. Link it:
```bash
supabase login
```
```bash
supabase link --project-ref <your-project-ref>
```
3. Workflow from now on. Every schema change is a migration file in git:
```bash
supabase migration new init_schema
```
Edit the SQL, then test locally:
```bash
supabase db reset
```
When it's right, push to remote:
```bash
supabase db push
```
4. Generate types for Nuxt:
```bash
supabase gen types typescript --local > types/database.types.ts
```
5. Set secrets on the remote project for the Edge Functions:
```bash
supabase secrets set FIRECRAWL_API_KEY=fc-... YOUTUBE_API_KEY=...
```

### 4.5 Branching
- `main`: production, auto-deploys to Vercel.
- Feature branches → PR → Vercel preview URL.
- Optional later: Supabase Branching, which gives each PR its own DB.

---

## 5. Database schema (first migration)

```sql
-- enums
create type meal_type as enum ('breakfast','lunch','snack','dinner','dessert');
create type cuisine   as enum ('chinese','italian','mexican','american','mediterranean','asian','other');

create table sources (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  kind          text not null check (kind in ('blog','youtube')),
  base_url      text not null,
  youtube_channel_id text,
  active        boolean default true,
  do_not_scrape boolean default false,
  created_at    timestamptz default now()
);

create table recipes (               -- external recipes (metadata + link-out)
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid references sources(id) on delete cascade,
  url           text unique not null,
  title         text not null,
  slug          text unique not null,
  summary       text,                -- YOUR words, not copied
  image_url     text,
  author        text,
  meal_types    meal_type[] default '{}',
  cuisine       cuisine default 'other',
  rating        numeric(3,2),        -- from JSON-LD aggregateRating
  review_count  int default 0,
  net_carbs_g   numeric(5,1),
  total_time_min int,
  published_at  timestamptz,
  score         numeric,             -- computed by ranker
  hidden        boolean default false,
  first_seen_at timestamptz default now(),
  last_seen_at  timestamptz default now()
);

create table videos (
  id            uuid primary key default gen_random_uuid(),
  source_id     uuid references sources(id) on delete cascade,
  youtube_id    text unique not null,
  title         text not null,
  thumbnail_url text,
  channel_title text,
  meal_types    meal_type[] default '{}',
  cuisine       cuisine default 'other',
  view_count    bigint, like_count bigint,
  published_at  timestamptz,
  score         numeric,
  hidden        boolean default false,
  fetched_at    timestamptz default now()
);

create table articles (              -- your original editorial content
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  dek          text,                 -- subtitle / standfirst
  body_md      text not null,
  hero_image   text,
  tags         text[] default '{}',
  status       text default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  author_id    uuid references auth.users(id)
);

create table features (              -- what's on the cover today
  id          uuid primary key default gen_random_uuid(),
  slot        text not null,         -- 'cover', 'breakfast', 'video', 'takeout' ...
  item_type   text not null check (item_type in ('recipe','video','article')),
  item_id     uuid not null,
  pinned      boolean default false, -- manual override beats the ranker
  starts_at   timestamptz default now(),
  ends_at     timestamptz
);

create table scrape_runs (
  id uuid primary key default gen_random_uuid(),
  job text, started_at timestamptz default now(), finished_at timestamptz,
  items_found int, items_upserted int, errors jsonb
);

-- RLS: public can read visible/published content; only service role writes
alter table recipes  enable row level security;
alter table videos   enable row level security;
alter table articles enable row level security;
alter table features enable row level security;
alter table sources  enable row level security;
alter table scrape_runs enable row level security;

create policy "public read recipes"  on recipes  for select using (not hidden);
create policy "public read videos"   on videos   for select using (not hidden);
create policy "public read articles" on articles for select using (status = 'published');
create policy "public read features" on features for select using (true);
-- Admin writes: add policies checking auth.uid() against an admins table, or do writes through server routes using the service key.
```

### Ranking ("highest rated", not just "most reviewed")
Use a Bayesian average so a recipe rated 5.0 from 3 reviews doesn't beat one rated 4.8 from 2,000 reviews:

```
score = (v / (v + m)) * R + (m / (v + m)) * C   +  freshness_bonus  +  taste_boost
  R = recipe rating, v = review_count, m = 50 (tunable), C = site-wide mean rating
  freshness_bonus = small decay over ~30 days from first_seen_at
  taste_boost     = +0.1 for chinese / italian / mexican (your editorial bias)
```
For videos: `log10(views) + 2 * (likes / views)` plus freshness.

---

## 6. Daily scraping pipeline

### 6.1 `scrape-blogs` Edge Function
For each active blog source:
1. **Discover** recipe URLs with Firecrawl `/map` on the site, or on a category page such as `/category/keto-breakfast`. Keep only URLs not seen in the last 7 days.
2. **Extract** with Firecrawl `/scrape` using `formats: ['json']` (or `/extract`) and a schema, *or* parse the page's `application/ld+json` Recipe block directly. JSON-LD is more accurate and cheaper.
   Schema fields: `title, author, image, aggregateRating.ratingValue, aggregateRating.ratingCount, nutrition.carbohydrateContent, nutrition.fiberContent, totalTime, recipeCategory, recipeCuisine, datePublished`.
3. **Classify** meal type and cuisine from `recipeCategory`/`recipeCuisine`, falling back to keyword rules on the title ("taco", "enchilada" → mexican; "lo mein", "fried rice" → chinese; "alfredo", "pizza" → italian).
4. **Summarise** in 1–2 sentences of original text. Optionally call Claude with "write a fresh 25-word teaser, don't copy phrases".
5. **Upsert** on `url` and log the result to `scrape_runs`.

Budget: about 20 new URLs per site per day × 5 sites = about 100 Firecrawl credits a day.

### 6.2 `fetch-youtube` Edge Function
- `channels` → `playlistItems` (uploads) for each recommended channel, plus `search.list?q=keto+breakfast|lunch|snack|dinner|dessert&order=viewCount&publishedAfter=<30 days ago>`.
- `videos.list?part=statistics` for view and like counts. Upsert on `youtube_id`.
- Quota: `search.list` costs 100 units, so 5 searches = 500. Channel pulls are about 1 unit each. Far under 10k.

### 6.3 Test Firecrawl by hand first
```bash
curl -s https://api.firecrawl.dev/v2/scrape -H "Authorization: Bearer $FIRECRAWL_API_KEY" -H "Content-Type: application/json" -d '{"url":"https://www.wholesomeyum.com/keto-pizza/","formats":["rawHtml"]}' | grep -o 'application/ld+json' | head
```
Check the Firecrawl docs for the current endpoint version (v1 vs v2) before coding against it.

### 6.4 Schedule it
```sql
-- enable extensions in Dashboard → Database → Extensions: pg_cron, pg_net
select cron.schedule('daily-scrape', '0 6 * * *', $$
  select net.http_post(
    url := 'https://<ref>.supabase.co/functions/v1/scrape-blogs',
    headers := jsonb_build_object('Authorization','Bearer ' || <service key from vault>)
  );
$$);
```
Store the key in **Supabase Vault**, not inline. Schedule `fetch-youtube` at 6:10 and `rank-and-feature` at 6:30.

---

## 7. Frontend (Nuxt 4)

### 7.1 Routes
```
/                         Cover: featured story, today's picks per meal, video rail, latest articles
/recipes                  All recipes, filter by meal type, cuisine, net carbs, time
/recipes/[meal]           breakfast | lunch | snacks | dinner | desserts
/recipes/r/[slug]         Recipe card page: summary, macros, source credit, "Cook it at Source"
/cuisine/[cuisine]        Takeout, Made Keto (chinese / italian / mexican)
/videos                   Video wall, sortable
/articles                 Editorial index
/articles/[slug]          Long-read article layout
/about                    Who's behind this, sources credited
/admin/*                  Auth-guarded: write articles, pin features, hide items, view scrape_runs
```

### 7.2 Data access
- `useSupabaseClient()` with the **anon key** for public reads (RLS protects you).
- Admin writes go through **Nuxt server routes** (`server/api/admin/*`) using `serverSupabaseServiceRole`, after checking the user is in the admins table.
- Use `routeRules` for ISR, e.g. `'/': { isr: 3600 }`, `'/recipes/**': { isr: 86400 }`. Pages stay fast and refresh after the daily scrape.
- Add `schema.org` Recipe or Article JSON-LD to your own pages for SEO. For external recipes, use `ItemList` + link rather than claiming the recipe as yours.

### 7.3 Design direction (proposal from the frontend-design skill; confirm or adjust)

**Concept: "The Market Edition."** Keto is a fat-and-produce cuisine, so take the palette from the ingredients rather than from generic magazine defaults. It's confident and clean, with strong photography, a lot of white space, and one bold device.

| Token | Hex | Use |
|---|---|---|
| Salt | `#FBFBF8` | Page background. Cool white, not cream |
| Cast Iron | `#1E2321` | Text, nav |
| Avocado | `#3E5B2E` | Primary brand, links, section bands |
| Yolk | `#F2B33D` | The one accent: net-carb badges, "featured" marker |
| Chili | `#C23B2A` | Sparingly: the Takeout, Made Keto column (chinese, mexican, italian) |
| Stone | `#D9DCD6` | Dividers, inactive filters |

**Sections:** no texture. Home sections are full-width bands spaced by their own top and bottom padding, with no margins, so they meet edge to edge and the last one meets the footer. Plain sections stay on Salt; two plain sections in a row are split by a 1px Stone rule inside the page container. Solid colour bands (Takeout) stay flat. (The wood-grain texture was removed in December 2026.)

**Type:**
- One family: **Bricolage Grotesque** (variable weight and optical size) for everything. Merriweather was dropped in December 2026.
- Headings and the wordmark (`font-display`): heavy weights (bold to extra-bold), tracked tighter (`-0.02em`, `-0.03em` on the cover). The optical-size axis gives large sizes the tighter display cut automatically.
- Reading, UI and meta (`font-sans`): paragraphs at 19px / 1.55 line-height, with measure capped at about 68 characters for articles. The net-carb numerals are Bricolage too.
- No other typefaces.

**The one bold thing:** the **net-carb number** is the signature element. Every recipe shows it as a large Yolk numeral ("4g") overlapping the corner of the photo. It's the number keto readers actually look for, so the most characteristic piece of data becomes the visual identity. Everything else stays quiet.

**Cover layout (desktop):**
```
┌──────────────────────────────────────────────────────────────┐
│ KETO MAG (wordmark)        Recipes  Takeout  Videos  Reads 🔍│
├──────────────────────────────────────┬───────────────────────┤
│                                      │ Breakfast  ▸ title 3g │
│   FULL-BLEED FEATURED PHOTO          │ Lunch      ▸ title 5g │
│                              [4g]    │ Snack      ▸ title 1g │
│   Featured headline, very large      │ Dinner     ▸ title 6g │
│   one-line dek · source credit       │ Dessert    ▸ title 2g │
├──────────────────────────────────────┴───────────────────────┤
│ Takeout, Made Keto  (Chili band): 3 cards Chinese/Italian/Mex │
├──────────────────────────────────────────────────────────────┤
│ Watch: horizontal video rail                                 │
├───────────────────────┬──────────────────────────────────────┤
│ Long read (article)   │ More stories list                    │
└───────────────────────┴──────────────────────────────────────┘
```
Mobile: featured image, then headline, then the meal list as a swipeable strip, then the rest stacked. Left-aligned text throughout. No centred paragraphs.

**Avoid:** cream and terracotta palettes, identical rounded SaaS cards with soft shadows everywhere, all-caps eyebrow labels on every section, fade-in on every scroll, newspaper hairline-rule density. Use one orchestrated load animation on the cover headline only, and respect `prefers-reduced-motion`.

**Do this when you start building:** in Claude Code, say "use the frontend-design skill to build the cover page from PLAN.md §7.3". The skill will critique and refine this token set before writing code.

---

## 8. Build order (milestones)

| Phase | Deliverable | Done when |
|---|---|---|
| **1. Foundation** | Repo, Nuxt scaffold, Supabase local and remote linked, CLAUDE.md, `.env.example` | `pnpm dev` runs; `supabase db reset` applies the migration |
| **2. Schema + seed** | First migration, `supabase/seed.sql` with the 5 blog and 5 YouTube sources plus about 20 hand-entered recipes | Studio shows data; generated types compile |
| **3. Design system** | Tailwind tokens, fonts, layout shell, header and footer, recipe card, net-carb badge | Storybook-style `/theme` page (public, noindex) looks right on mobile and desktop |
| **4. Pages** | Cover, recipe index and filter, meal pages, recipe detail, videos, articles | All read from Supabase; ISR configured |
| **5. Scrapers** | `scrape-blogs`, `fetch-youtube`, `rank-and-feature` Edge Functions | Manual `supabase functions serve` run fills local DB |
| **6. Automation** | pg_cron schedules on remote; `scrape_runs` admin view | A full day passes with new content and no errors |
| **7. Admin** | Supabase Auth (magic link), article editor (Markdown), pin and hide controls | You can publish an article and pin a cover story |
| **8. Launch** | Vercel deploy, domain, sitemap, OG images, `/security-review`, Lighthouse ≥ 90 | Live |
| **Later** | Newsletter (Resend or Buttondown), saved recipes per user, search (Postgres full-text), "Takeout, Made Keto" weekly column | |

---

## 9. Deploy

**Live site:** https://keto-magazine.vercel.app (Vercel's production address; no custom domain yet). First deployed 2026-12-13.

The project was created in the Vercel dashboard: **Add New → Project**, import this GitHub repo, and keep the Nuxt preset's build and output settings as they are. Don't use "Import .env": the local `.env` points at the local Supabase and holds scraper keys the site doesn't need.

Add these in the Vercel project settings for Production and Preview:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_KEY` | the public anon (publishable) key |
| `NUXT_FDC_API_KEY` | the USDA FoodData Central key (server-only) |
| `SUPABASE_SECRET_KEY` | the secret (service-role) key, server-only: the admin routes write with it |
| `NUXT_PUBLIC_SITE_URL` | the domain, once it is connected (optional before that) |

Only `server/api/admin/*` uses the secret key, after checking you're in the `admins` table. Pushing to `main` deploys to production, and PRs get preview URLs.

**Build cache is off** (`VERCEL_FORCE_NO_BUILD_CACHE=1` for Production and Preview). On 2026-12-13, builds that restored Vercel's build cache bundled the wrong h3 version. Every page then failed to load data (`event.req.headers.get is not a function` in the runtime logs), and showed only the header and footer. Clean builds work. If you ever turn the cache back on, check a page renders content after the next deploy.

For the admin magic link to work, set Supabase **Authentication → URL Configuration**: Site URL `https://keto-magazine.vercel.app`, plus `https://keto-magazine.vercel.app/confirm` in Redirect URLs. Update both, and `NUXT_PUBLIC_SITE_URL`, when a domain is connected.

Pages are cached on Vercel for up to an hour (`routeRules` in `nuxt.config.ts`), so the daily scrape shows up on the live site within about an hour of the 06:00 UTC run. The local `pnpm dev` site reads the local Supabase, so it never shows what the production scrapers add.

---

## 10. Costs to expect (starting out)
Supabase free · Vercel free · YouTube API free · Firecrawl: free tier while building, then the Hobby plan (about $16–20/month) for daily scraping · domain about $12/year.
