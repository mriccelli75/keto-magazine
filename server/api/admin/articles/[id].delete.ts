// Delete an article. Its photo stays in storage, in case another article uses it.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const { data, error } = await db.from('articles').delete().eq('id', id).select('id')
  if (error) dbFail('delete article', error)
  if (!data.length) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  setResponseStatus(event, 204)
  return null
})
