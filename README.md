# keto-mag

An editorial, magazine-style website for keto recipes and lifestyle articles: our own articles and recipes, plus daily curated picks of top-rated keto recipes and YouTube videos.

**Live site:** https://keto-magazine.vercel.app

Built with Nuxt 4, Tailwind CSS v4 and Supabase, hosted on Vercel. The full build plan is in [`PLAN.md`](PLAN.md); deployment notes are in its section 9.

## Develop

Needs Node 22, pnpm, Docker (for local Supabase) and the Supabase CLI. Copy `.env.example` to `.env` and fill it in.

```bash
pnpm install
supabase start      # local Supabase
supabase db reset   # build the local database from migrations and seed
pnpm dev            # http://localhost:3000
```

The local site reads the local database, not production.

## Other commands

```bash
pnpm test              # unit tests
pnpm gen:types         # regenerate Supabase types after a migration
pnpm functions:serve   # run the Edge Functions locally
pnpm functions:check   # type-check, lint and test the Edge Functions (needs Deno)
```

## Deploy

Merging to `main` deploys to production on Vercel. Pull requests get preview URLs.
