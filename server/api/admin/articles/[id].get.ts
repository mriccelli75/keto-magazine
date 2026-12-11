export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const { data, error } = await db.from('articles').select(ARTICLE_ADMIN_FIELDS).eq('id', id).maybeSingle()
  if (error) dbFail('read article', error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  return data
})
