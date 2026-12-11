// Scraper runs over the last 7 days, newest first (the scrape_health view, service role only).
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const { data, error } = await db.from('scrape_health').select('*').gte('started_at', since).order('started_at', { ascending: false }).limit(100)
  if (error) dbFail('health', error)
  return data
})
