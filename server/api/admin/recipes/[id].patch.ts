// Hide or show a recipe. Only the hidden flag can change here.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const id = routeId(event)
  const body = await readBody(event).catch(() => null)
  if (typeof body?.hidden !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Send { hidden: true | false }' })

  const { data, error } = await db.from('recipes').update({ hidden: body.hidden }).eq('id', id).select('id, hidden').maybeSingle()
  if (error) dbFail('hide recipe', error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Recipe not found' })

  // A hidden recipe can't stay pinned as the cover.
  if (body.hidden) {
    const now = new Date().toISOString()
    const { error: unpinError } = await db.from('features').update({ ends_at: now })
      .eq('slot', 'cover').eq('item_id', id).or(`ends_at.is.null,ends_at.gt.${now}`)
    if (unpinError) dbFail('unpin hidden recipe', unpinError)
  }
  return data
})
