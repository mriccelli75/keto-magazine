// Save every field and the recipe list. published_at is set the first time a collection is
// published and kept after, so unpublishing and republishing doesn't change its date.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const { items, ...input } = await readCollection(event)

  const { data: current, error: readError } = await db.from('collections').select('published_at').eq('id', id).maybeSingle()
  if (readError) dbFail('read collection', readError)
  if (!current) throw createError({ statusCode: 404, statusMessage: 'Collection not found' })
  await assertCollectionSlugFree(db, input.slug, id)
  await assertRecipesExist(db, items.map(i => i.recipe_id))

  const published_at = input.status === 'published' ? (current.published_at ?? new Date().toISOString()) : current.published_at
  const { error } = await db.from('collections').update({ ...input, published_at }).eq('id', id)
  if (error) dbFail('update collection', error)
  await saveItems(db, id, items)

  return readCollectionForEditor(db, id)
})
