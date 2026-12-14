// Every collection, drafts included, newest first, with how many recipes each has.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const { data, error } = await db.from('collections')
    .select('id, slug, title, status, published_at, updated_at, items:collection_items(count)')
    .order('updated_at', { ascending: false })
    .limit(500)
  if (error) dbFail('list collections', error)
  return data.map(({ items, ...c }) => ({ ...c, count: items[0]?.count ?? 0 }))
})
