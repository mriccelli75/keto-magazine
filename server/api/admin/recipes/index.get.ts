import { ilikePattern } from '#shared/utils/admin'

// Search recipes by title, hidden ones included. With no search, the highest-ranked first.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const q = getQuery(event).q
  const pattern = typeof q === 'string' ? ilikePattern(q) : null

  let query = db.from('recipes')
    .select('id, slug, title, net_carbs_g, cuisine, image_url, hidden, source:sources(name)')
    .order('score', { ascending: false, nullsFirst: false })
    .limit(40)
  if (pattern) query = query.ilike('title', pattern)
  const { data, error } = await query
  if (error) dbFail('search recipes', error)
  return data
})
