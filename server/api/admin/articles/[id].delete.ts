import { articlePagesToRefresh } from '#shared/utils/revalidate'

// Delete an article. Its photo stays in storage, in case another article uses it.
// If it was published, the cached pages that showed it are refreshed.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const { data, error } = await db.from('articles').delete().eq('id', id).select('slug, status')
  if (error) dbFail('delete article', error)
  if (!data.length) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  await revalidatePages(event, articlePagesToRefresh(data[0]!, null))
  setResponseStatus(event, 204)
  return null
})
