// Every article, drafts included, newest first. No bodies: the list doesn't need them.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const { data, error } = await db.from('articles')
    .select('id, slug, title, status, published_at')
    .order('published_at', { ascending: false, nullsFirst: true })
    .limit(500)
  if (error) dbFail('list articles', error)
  return data
})
