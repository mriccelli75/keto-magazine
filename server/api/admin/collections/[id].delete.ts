// Delete a collection. Its recipes stay; only the list and our notes go.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const { data, error } = await db.from('collections').delete().eq('id', id).select('id')
  if (error) dbFail('delete collection', error)
  if (!data.length) throw createError({ statusCode: 404, statusMessage: 'Collection not found' })
  setResponseStatus(event, 204)
  return null
})
