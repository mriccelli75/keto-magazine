export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  return readCollectionForEditor(db, routeId(event))
})
