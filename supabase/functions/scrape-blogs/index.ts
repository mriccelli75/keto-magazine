/**
 * scrape-blogs (PLAN.md §6.1): find new keto recipes on one blog and store their metadata.
 *
 * Each call handles the one active blog source that is most overdue and hasn't been scraped in
 * the last 20 hours, so every site is scraped at most once a day and a call stays well inside
 * the Edge Function time limit. pg_cron calls it a few times each morning, once per site.
 *
 *   1. Check the site's robots.txt (and its do_not_scrape flag, via claim_blog_source()).
 *   2. Discover recipe URLs with Firecrawl /map, searching for a term that rotates daily.
 *   3. Skip URLs we have already handled in the last 7 days, or that turned out not to be recipes.
 *   4. Scrape up to SCRAPE_PER_SOURCE pages (default 5) and read their Recipe JSON-LD.
 *   5. Store metadata only, with a summary in our own words, and log the run to scrape_runs.
 *
 * Firecrawl credits per call: 1 map + up to SCRAPE_PER_SOURCE scrapes.
 */
import { createFirecrawl } from '../_shared/firecrawl.ts'
import { classifyCuisine, classifyMeals } from '../_shared/classify.ts'
import { netCarbs, parseRecipe, type RecipeMeta } from '../_shared/jsonld.ts'
import { isAllowed, parseRobots, type RobotsGroups } from '../_shared/robots.ts'
import { summarize } from '../_shared/summary.ts'
import { looksLikeRecipeUrl, normalizeUrl, slugify, uniqueSlug } from '../_shared/urls.ts'
import {
  adminClient, env, errorMessage, json, rejectUnlessCron, startRun, type Admin,
} from '../_shared/runtime.ts'
import type { Database } from '../_shared/database.types.ts'

type Source = Database['public']['Tables']['sources']['Row']
type ScrapeStatus = 'recipe' | 'not_recipe' | 'skipped' | 'failed'

/** A keto magazine: anything above this per serving isn't a pick. */
const MAX_NET_CARBS_G = 15
/** Stop starting new scrapes after this long, leaving room under the 150 s limit. */
const TIME_BUDGET_MS = 100_000
const RECHECK_AFTER_DAYS = 7
const USER_AGENT = 'keto-mag/1.0 (recipe link-out magazine)'

/** Rotates daily, so discovery covers different parts of each site and leans to the editorial tastes. */
const SEARCH_TERMS = ['keto recipe', 'pizza', 'mexican', 'chinese', 'pasta', 'chicken', 'breakfast', 'dessert', 'taco', 'snack']

async function loadRobots(baseUrl: string): Promise<RobotsGroups | 'blocked'> {
  const res = await fetch(new URL('/robots.txt', baseUrl), {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  })
  if (res.status === 404 || res.status === 410) return new Map()
  const text = await res.text()
  // Anything else we can't read (bot walls, errors, an HTML page) counts as a no.
  if (!res.ok || /^\s*</.test(text)) return 'blocked'
  return parseRobots(text)
}

async function candidateUrls(db: Admin, source: Source, mapped: string[], robots: RobotsGroups) {
  const since = new Date(Date.now() - RECHECK_AFTER_DAYS * 86_400_000).toISOString()

  const [scraped, recent] = await Promise.all([
    db.from('scraped_urls').select('url, status, last_scraped_at').eq('source_id', source.id),
    db.from('recipes').select('url').eq('source_id', source.id).gte('last_seen_at', since),
  ])
  if (scraped.error) throw new Error(scraped.error.message)
  if (recent.error) throw new Error(recent.error.message)

  const done = new Set(recent.data.map(r => r.url))
  const known = new Set<string>()
  for (const s of scraped.data) {
    known.add(s.url)
    if (s.status === 'not_recipe' || s.status === 'skipped' || s.last_scraped_at >= since) done.add(s.url)
  }

  const urls = [...new Set(mapped.map(normalizeUrl).filter((u): u is string => u !== null))]
    .filter(u => looksLikeRecipeUrl(u, source.base_url) && isAllowed(robots, u) && !done.has(u))

  // Pages we have never seen come first; recipes due a refresh of their rating come after.
  return [...urls.filter(u => !known.has(u)), ...urls.filter(u => known.has(u))]
}

async function record(db: Admin, source: Source, url: string, status: ScrapeStatus, detail: string | null) {
  const { error } = await db.from('scraped_urls').upsert({
    url, source_id: source.id, status, detail, last_scraped_at: new Date().toISOString(),
  })
  if (error) throw new Error(`Could not record ${url}: ${error.message}`)
}

/**
 * The image URL if it really serves an image, else null. Some sites' JSON-LD points at files
 * that no longer exist, and a broken image is worse than the card's plain placeholder.
 */
async function workingImage(url: string | null): Promise<string | null> {
  if (!url) return null
  try {
    const href = new URL(url).href // percent-encodes accents and spaces
    const res = await fetch(href, {
      headers: { 'User-Agent': USER_AGENT, 'Range': 'bytes=0-0' },
      signal: AbortSignal.timeout(10_000),
    })
    await res.body?.cancel()
    return res.ok && (res.headers.get('content-type') ?? '').startsWith('image/') ? href : null
  } catch {
    return null
  }
}

/** Insert a new recipe, or refresh the numbers on one we already have. Returns which it did. */
async function saveRecipe(db: Admin, source: Source, url: string, meta: RecipeMeta, net: number | null) {
  const now = new Date().toISOString()
  const imageUrl = await workingImage(meta.imageUrl)
  const existing = await db.from('recipes').select('id').eq('url', url).maybeSingle()
  if (existing.error) throw new Error(existing.error.message)

  if (existing.data) {
    // Editorial fields (title, summary, slug, meal types, cuisine, hidden) are left alone.
    const { error } = await db.from('recipes').update({
      rating: meta.rating,
      review_count: meta.reviewCount,
      net_carbs_g: net,
      total_time_min: meta.totalTimeMin,
      author: meta.author,
      ...(imageUrl ? { image_url: imageUrl } : {}),
      last_seen_at: now,
    }).eq('id', existing.data.id)
    if (error) throw new Error(error.message)
    return 'updated' as const
  }

  const meals = classifyMeals(meta.categories, meta.title)
  const cuisine = classifyCuisine(meta.cuisines, meta.title)
  const base = slugify(meta.title)
  const taken = await db.from('recipes').select('slug').like('slug', `${base}%`)
  if (taken.error) throw new Error(taken.error.message)

  const { error } = await db.from('recipes').insert({
    source_id: source.id,
    url,
    title: meta.title,
    slug: uniqueSlug(base, new Set(taken.data.map(r => r.slug))),
    summary: summarize({
      meals, cuisine, totalTimeMin: meta.totalTimeMin,
      rating: meta.rating, reviewCount: meta.reviewCount, sourceName: source.name,
    }),
    image_url: imageUrl,
    author: meta.author,
    meal_types: meals,
    cuisine,
    rating: meta.rating,
    review_count: meta.reviewCount,
    net_carbs_g: net,
    total_time_min: meta.totalTimeMin,
    published_at: meta.publishedAt,
    first_seen_at: now,
    last_seen_at: now,
  })
  if (error) throw new Error(error.message)
  return 'added' as const
}

Deno.serve(async (req) => {
  const rejected = await rejectUnlessCron(req)
  if (rejected) return rejected

  const started = Date.now()
  const db = adminClient()
  const run = await startRun(db, 'scrape-blogs')
  const counts = { candidates: 0, scraped: 0, added: 0, updated: 0, skipped: 0, notRecipe: 0, failed: 0 }

  try {
    const claimed = await db.rpc('claim_blog_source')
    if (claimed.error) throw new Error(claimed.error.message)
    const source = claimed.data[0]
    if (!source) {
      await run.finish(0, 0)
      return json({ message: 'Every active blog has been scraped in the last 20 hours.' })
    }

    const robots = await loadRobots(source.base_url)
    if (robots === 'blocked') {
      run.errors.push({ url: source.base_url, message: 'robots.txt could not be read, so the site was skipped' })
      await run.finish(0, 0)
      return json({ source: source.name, message: 'Skipped: robots.txt could not be read.' })
    }

    const perSource = Number(Deno.env.get('SCRAPE_PER_SOURCE') ?? 5)
    const firecrawl = createFirecrawl(env('FIRECRAWL_API_KEY'))
    const search = SEARCH_TERMS[Math.floor(Date.now() / 86_400_000) % SEARCH_TERMS.length]!

    const mapped = await firecrawl.map(source.base_url, search)
    const candidates = await candidateUrls(db, source, mapped, robots)
    counts.candidates = candidates.length

    for (const url of candidates.slice(0, perSource)) {
      if (Date.now() - started > TIME_BUDGET_MS) break
      counts.scraped++
      try {
        const page = await firecrawl.rawHtml(url)
        if (page.status && page.status >= 400) {
          counts.failed++
          await record(db, source, url, 'failed', `HTTP ${page.status}`)
          continue
        }
        const meta = parseRecipe(page.html)
        if (!meta) {
          counts.notRecipe++
          await record(db, source, url, 'not_recipe', 'No Recipe JSON-LD')
          continue
        }
        const net = netCarbs(meta, source.carbs_are_net)
        if (net !== null && net > MAX_NET_CARBS_G) {
          counts.skipped++
          await record(db, source, url, 'skipped', `${net} g net carbs`)
          continue
        }
        const result = await saveRecipe(db, source, url, meta, net)
        counts[result]++
        await record(db, source, url, 'recipe', null)
      } catch (e) {
        counts.failed++
        run.errors.push({ url, message: errorMessage(e) })
        await record(db, source, url, 'failed', errorMessage(e).slice(0, 500)).catch(() => {})
      }
    }

    await run.finish(counts.candidates, counts.added + counts.updated)
    return json({ source: source.name, search, ...counts })
  } catch (e) {
    run.errors.push({ message: errorMessage(e) })
    await run.finish(counts.candidates, counts.added + counts.updated)
    console.error('[scrape-blogs]', errorMessage(e))
    return json({ error: 'The scrape failed; see scrape_runs for details.' }, 500)
  }
})
