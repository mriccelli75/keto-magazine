// Today's cover row (pinned beats ranked, as on the site) and its recipe.
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event)
  const now = new Date().toISOString()
  const { data: feature, error } = await db.from('features')
    .select('id, item_id, pinned, starts_at, ends_at')
    .eq('slot', 'cover').eq('item_type', 'recipe').lte('starts_at', now).or(`ends_at.is.null,ends_at.gt.${now}`)
    .order('pinned', { ascending: false }).order('starts_at', { ascending: false })
    .limit(1).maybeSingle()
  if (error) dbFail('read cover', error)
  if (!feature) return { pinned: false, recipe: null }

  const { data: recipe, error: recipeError } = await db.from('recipes').select('id, slug, title, net_carbs_g, image_url, hidden').eq('id', feature.item_id).maybeSingle()
  if (recipeError) dbFail('read cover recipe', recipeError)
  return { pinned: feature.pinned, since: feature.starts_at, recipe }
})
