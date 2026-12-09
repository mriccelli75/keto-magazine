/**
 * GET /api/foods/search?q=almond flour -> { basic: FoodHit[], branded: FoodHit[] }
 * Cached for a day per query (and at the CDN), to stay well inside FDC's 1,000 calls an hour.
 */
export default defineCachedEventHandler(async (event) => {
  const q = normalizeQuery(getQuery(event).q)
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400')
  return searchFoods(q)
}, {
  maxAge: 86_400,
  name: 'fdc-search',
  getKey: event => normalizeQuery(getQuery(event).q),
})

function normalizeQuery(raw: unknown): string {
  const q = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().toLowerCase() : ''
  if (q.length < 2 || q.length > 80) {
    throw createError({ statusCode: 400, statusMessage: 'Search for 2 to 80 characters' })
  }
  return q
}
