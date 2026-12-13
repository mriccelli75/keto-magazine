import type { Database } from '~~/types/database.types'
import type { RecipeCardData } from '~/composables/useRecipes'
import type { Cuisine, MealType } from '~/utils/taxonomy'

type CoverRecipe = RecipeCardData & { summary: string | null }

/** Candidates fetched per slot, so a slot can skip recipes already used higher up. */
const DEPTH = 8

/**
 * Everything on the cover in one request round. No recipe appears twice.
 *
 * Fill order: cover story, then one pick per meal, then one per Takeout cuisine, then "more".
 * Cover story: a current `features` row for slot 'cover' if there is one (RLS only returns
 * current rows); otherwise the best-scoring Takeout-cuisine recipe with a photo.
 */
export function useCover() {
  const client = useSupabaseClient<Database>()
  const coverFields = `${CARD_FIELDS}, summary` as const
  const best = { ascending: false, nullsFirst: false } as const

  return useAsyncData('cover', async () => {
    const [feature, storyCandidates, more, ...slots] = await Promise.all([
      client.from('features').select('item_id')
        .eq('slot', 'cover').eq('item_type', 'recipe')
        .order('pinned', { ascending: false }).order('starts_at', { ascending: false })
        .limit(1).maybeSingle(),
      client.from('recipes').select(coverFields)
        .in('cuisine', [...TAKEOUT_CUISINES]).not('image_url', 'is', null)
        .order('score', best).limit(1).maybeSingle(),
      client.from('recipes').select(CARD_FIELDS).order('score', best).limit(24),
      ...MEALS.map(m => client.from('recipes').select(CARD_FIELDS)
        .contains('meal_types', [m.value]).order('score', best).limit(DEPTH)),
      ...TAKEOUT_CUISINES.map(c => client.from('recipes').select(CARD_FIELDS)
        .eq('cuisine', c).order('score', best).limit(DEPTH)),
    ])

    for (const r of [feature, storyCandidates, more, ...slots]) {
      if (r.error) {
        console.error('[cover]', r.error.message)
        throw createError({ statusCode: 500, statusMessage: 'The home page could not be loaded' })
      }
    }

    let story: CoverRecipe | null = storyCandidates.data
    if (feature.data) {
      const pinned = await client.from('recipes').select(coverFields).eq('id', feature.data.item_id).maybeSingle()
      if (pinned.data) story = pinned.data
    }

    const used = new Set<string>(story ? [story.id] : [])
    const take = (candidates: RecipeCardData[] | null) => {
      const pick = (candidates ?? []).find(r => !used.has(r.id)) ?? null
      if (pick) used.add(pick.id)
      return pick
    }

    const mealSlots = slots.slice(0, MEALS.length)
    const takeoutSlots = slots.slice(MEALS.length)

    const picks = MEALS
      .map((m, i) => ({ meal: m.value as MealType, recipe: take(mealSlots[i]!.data as RecipeCardData[]) }))
      .filter((p): p is { meal: MealType, recipe: RecipeCardData } => p.recipe !== null)

    const takeout = TAKEOUT_CUISINES
      .map((c, i) => ({ cuisine: c as Cuisine, recipe: take(takeoutSlots[i]!.data as RecipeCardData[]) }))
      .filter((t): t is { cuisine: Cuisine, recipe: RecipeCardData } => t.recipe !== null)

    const rest = (more.data ?? []).filter(r => !used.has(r.id)).slice(0, 8) satisfies RecipeCardData[]

    return { story, picks, takeout, more: rest }
  })
}
