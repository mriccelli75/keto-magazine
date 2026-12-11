import { isUuid } from '#shared/utils/admin'

// Pin a recipe as the cover story. It stays until you unpin it or pin another; the daily
// ranker leaves a pinned cover alone.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const body = await readBody(event).catch(() => null)
  const recipeId = body?.recipeId
  if (!isUuid(recipeId)) throw createError({ statusCode: 400, statusMessage: 'Send { recipeId }' })

  const { data: recipe, error } = await db.from('recipes').select('id, hidden').eq('id', recipeId).maybeSingle()
  if (error) dbFail('read recipe', error)
  if (!recipe) throw createError({ statusCode: 404, statusMessage: 'Recipe not found' })
  if (recipe.hidden) throw createError({ statusCode: 409, statusMessage: 'Show this recipe before pinning it' })

  await endPinnedCovers(db)
  const { error: insertError } = await db.from('features').insert({ slot: 'cover', item_type: 'recipe', item_id: recipeId, pinned: true })
  if (insertError) dbFail('pin cover', insertError)
  setResponseStatus(event, 201)
  return { pinned: true, recipeId }
})
