// Hide or show a video. Only the hidden flag can change here.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const body = await readBody(event).catch(() => null)
  if (typeof body?.hidden !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Send { hidden: true | false }' })

  const { data, error } = await db.from('videos').update({ hidden: body.hidden }).eq('id', id).select('id, hidden').maybeSingle()
  if (error) dbFail('hide video', error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Video not found' })
  return data
})
