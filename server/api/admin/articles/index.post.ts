import { articlePagesToRefresh } from '#shared/utils/revalidate'

// Create an article (a draft, or published straight away). Publishing refreshes the cached pages.
export default defineEventHandler(async (event) => {
  const { db, userId } = await requireAdmin(event)
  const input = await readArticle(event)
  await assertSlugFree(db, input.slug)
  const { data, error } = await db.from('articles')
    .insert({ ...input, author_id: userId, published_at: input.status === 'published' ? new Date().toISOString() : null })
    .select(ARTICLE_ADMIN_FIELDS)
    .single()
  if (error) dbFail('create article', error)
  await revalidatePages(event, articlePagesToRefresh(null, data))
  setResponseStatus(event, 201)
  return data
})
