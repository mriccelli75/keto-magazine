// Unpin the cover. Until the ranker runs (06:40 UTC), the site shows the best-scoring
// Takeout recipe, or today's ranked cover if it is still current.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const ended = await endPinnedCovers(db)
  return { unpinned: ended > 0 }
})
