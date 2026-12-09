/**
 * rank-and-feature (PLAN.md §3): recompute every score, then choose today's cover story.
 * Runs after scrape-blogs and fetch-youtube. The logic lives in SQL (rank_content() and
 * feature_cover() in the scraper_pipeline migration) so the seed uses exactly the same ranking.
 */
import { adminClient, errorMessage, json, rejectUnlessCron, startRun } from '../_shared/runtime.ts'

Deno.serve(async (req) => {
  const rejected = await rejectUnlessCron(req)
  if (rejected) return rejected

  const db = adminClient()
  const run = await startRun(db, 'rank-and-feature')

  try {
    const ranked = await db.rpc('rank_content')
    if (ranked.error) throw new Error(`Ranking: ${ranked.error.message}`)
    const cover = await db.rpc('feature_cover')
    if (cover.error) throw new Error(`Choosing the cover: ${cover.error.message}`)

    const scores = ranked.data as { recipes_scored: number, videos_scored: number }
    await run.finish(scores.recipes_scored + scores.videos_scored, scores.recipes_scored + scores.videos_scored)
    return json({ ...scores, cover: cover.data ?? 'unchanged (pinned, or no eligible recipe)' })
  } catch (e) {
    run.errors.push({ message: errorMessage(e) })
    await run.finish(0, 0)
    console.error('[rank-and-feature]', errorMessage(e))
    return json({ error: 'Ranking failed; see scrape_runs for details.' }, 500)
  }
})
