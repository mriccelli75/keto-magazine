// Save every field. published_at is set the first time an article is published and kept after,
// so unpublishing and republishing doesn't change its date.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const input = await readArticle(event)

  const { data: current, error: readError } = await db.from('articles').select('published_at').eq('id', id).maybeSingle()
  if (readError) dbFail('read article', readError)
  if (!current) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  await assertSlugFree(db, input.slug, id)

  const published_at = input.status === 'published' ? (current.published_at ?? new Date().toISOString()) : current.published_at
  const { data, error } = await db.from('articles').update({ ...input, published_at }).eq('id', id).select(ARTICLE_ADMIN_FIELDS).single()
  if (error) dbFail('update article', error)
  return data
})
