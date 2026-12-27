/**
 * fetch-youtube (PLAN.md §6.2): new recipe videos from the YouTube Data API, never by scraping.
 *
 *   * The latest 50 uploads of each active YouTube source (1 unit each). Our channels post
 *     mostly Shorts and vlogs now, so their recipe videos sit further back than the last 25.
 *   * Keto videos from the last 90 days for each meal and for the dishes the site features
 *     (pizza, pasta, Chinese, Mexican...), 25 results each (100 units per search).
 *   * Fresh view and like counts for the videos we already show (1 unit per 50).
 *
 * About 1,420 of the 10,000 daily quota units. Videos from our own channels need to look like
 * recipes (KetoConnect also posts vlogs). Search results from other channels must also say
 * "keto" in the title and have 20,000+ views. Shorts and videos under three minutes are left out.
 * Existing rows get fresh numbers and title, and their meal type and cuisine are worked out again
 * from that title so classifier changes reach old videos too. Their hidden flag stays.
 */
import { classifyCuisine, classifyMeals, isRecipeVideo } from '../_shared/classify.ts'
import { createYouTube, type VideoInfo } from '../_shared/youtube.ts'
import { adminClient, env, errorMessage, json, rejectUnlessCron, startRun } from '../_shared/runtime.ts'

const SEARCHES = [
  // One per meal
  'keto breakfast recipe', 'keto lunch recipe', 'keto snack recipe', 'keto dinner recipe', 'keto dessert recipe',
  // The editorial favourites (CLAUDE.md): Italian, Chinese, Mexican and Chipotle
  'keto pizza recipe', 'keto pasta recipe', 'keto lasagna', 'keto fried rice', 'keto chinese food',
  'keto orange chicken', 'keto mexican recipe', 'keto tacos', 'keto chipotle bowl',
]
const UPLOADS_PER_CHANNEL = 50
const SEARCH_DAYS = 90
const MIN_MINUTES = 3
const MIN_SEARCH_VIEWS = 20_000

Deno.serve(async (req) => {
  const rejected = await rejectUnlessCron(req)
  if (rejected) return rejected

  const db = adminClient()
  const run = await startRun(db, 'fetch-youtube')
  const counts = { found: 0, added: 0, refreshed: 0, rejected: 0 }

  try {
    const yt = createYouTube(env('YOUTUBE_API_KEY'))

    const sources = await db.from('sources').select('id, name, youtube_channel_id')
      .eq('kind', 'youtube').eq('active', true).eq('do_not_scrape', false)
    if (sources.error) throw new Error(sources.error.message)
    const sourceByChannel = new Map(sources.data
      .filter(s => s.youtube_channel_id)
      .map(s => [s.youtube_channel_id!, s.id]))

    const existing = await db.from('videos').select('youtube_id')
    if (existing.error) throw new Error(existing.error.message)
    const have = new Set(existing.data.map(v => v.youtube_id))

    const ids = new Set<string>(have)
    const fromSearch = new Set<string>()
    for (const channelId of sourceByChannel.keys()) {
      try {
        for (const id of await yt.latestUploads(channelId, UPLOADS_PER_CHANNEL)) ids.add(id)
      } catch (e) {
        run.errors.push({ url: `youtube channel ${channelId}`, message: errorMessage(e) })
      }
    }
    const after = new Date(Date.now() - SEARCH_DAYS * 86_400_000)
    for (const q of SEARCHES) {
      try {
        for (const id of await yt.search(q, after)) {
          if (!ids.has(id)) fromSearch.add(id)
          ids.add(id)
        }
      } catch (e) {
        run.errors.push({ url: `youtube search "${q}"`, message: errorMessage(e) })
      }
    }

    const details = await yt.details([...ids])

    const isPick = (v: VideoInfo) => {
      if (v.madeForKids || v.durationMin === null || v.durationMin < MIN_MINUTES) return false
      if (!isRecipeVideo(v.title)) return false
      if (sourceByChannel.has(v.channelId)) return true
      return fromSearch.has(v.youtubeId) && /\bketo\b/i.test(v.title) && (v.viewCount ?? 0) >= MIN_SEARCH_VIEWS
    }

    const now = new Date().toISOString()
    const refresh = details.filter(v => have.has(v.youtubeId))
    const additions = details.filter(v => !have.has(v.youtubeId))
    const picks = additions.filter(isPick)
    counts.found = additions.length
    counts.rejected = additions.length - picks.length

    if (refresh.length) {
      // Upsert with only these columns: the conflict path updates them and leaves the rest alone.
      const { error } = await db.from('videos').upsert(refresh.map(v => ({
        youtube_id: v.youtubeId,
        title: v.title,
        thumbnail_url: v.thumbnailUrl,
        meal_types: classifyMeals([], v.title),
        cuisine: classifyCuisine([], v.title),
        view_count: v.viewCount,
        like_count: v.likeCount,
        fetched_at: now,
      })), { onConflict: 'youtube_id' })
      if (error) throw new Error(`Refreshing videos: ${error.message}`)
      counts.refreshed = refresh.length
    }

    if (picks.length) {
      const { error } = await db.from('videos').insert(picks.map(v => ({
        source_id: sourceByChannel.get(v.channelId) ?? null,
        youtube_id: v.youtubeId,
        title: v.title,
        thumbnail_url: v.thumbnailUrl,
        channel_title: v.channelTitle,
        meal_types: classifyMeals([], v.title),
        cuisine: classifyCuisine([], v.title),
        view_count: v.viewCount,
        like_count: v.likeCount,
        published_at: v.publishedAt,
        fetched_at: now,
      })))
      if (error) throw new Error(`Adding videos: ${error.message}`)
      counts.added = picks.length
    }

    await run.finish(counts.found, counts.added + counts.refreshed)
    return json(counts)
  } catch (e) {
    run.errors.push({ message: errorMessage(e) })
    await run.finish(counts.found, counts.added + counts.refreshed)
    console.error('[fetch-youtube]', errorMessage(e))
    return json({ error: 'The YouTube fetch failed; see scrape_runs for details.' }, 500)
  }
})
