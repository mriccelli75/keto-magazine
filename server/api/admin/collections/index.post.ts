// Create a collection (a draft, or published straight away) with its recipes.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const { items, ...input } = await readCollection(event)
  await assertCollectionSlugFree(db, input.slug)
  await assertRecipesExist(db, items.map(i => i.recipe_id))

  const { data, error } = await db.from('collections')
    .insert({ ...input, published_at: input.status === 'published' ? new Date().toISOString() : null })
    .select('id')
    .single()
  if (error) dbFail('create collection', error)
  await saveItems(db, data.id, items)

  setResponseStatus(event, 201)
  return readCollectionForEditor(db, data.id)
})
