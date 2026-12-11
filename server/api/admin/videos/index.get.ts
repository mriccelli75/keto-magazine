import { ilikePattern } from '#shared/utils/admin'

// Search videos by title, hidden ones included.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const q = getQuery(event).q
  const pattern = typeof q === 'string' ? ilikePattern(q) : null

  let query = db.from('videos')
    .select('id, youtube_id, title, channel_title, thumbnail_url, hidden')
    .order('score', { ascending: false, nullsFirst: false })
    .limit(40)
  if (pattern) query = query.ilike('title', pattern)
  const { data, error } = await query
  if (error) dbFail('search videos', error)
  return data
})
