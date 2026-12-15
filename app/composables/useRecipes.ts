import type { Database, Tables } from '~~/types/database.types'
import type { Cuisine, RecipeFilters } from '~/utils/taxonomy'

/** The fields a recipe card needs. Metadata only: we never store or show another site's recipe text. */
export const CARD_FIELDS = 'id, slug, title, image_url, net_carbs_g, rating, review_count, total_time_min, cuisine, meal_types, source:sources(name)' as const

export type RecipeCardData = Pick<
  Tables<'recipes'>,
  'id' | 'slug' | 'title' | 'image_url' | 'net_carbs_g' | 'rating' | 'review_count' | 'total_time_min' | 'cuisine' | 'meal_types'
> & { source: { name: string } | null }

export type RecipeDetail = Tables<'recipes'> & { source: { name: string, base_url: string } | null }

export const PAGE_SIZE = 24

function fail(error: { message: string }): never {
  // Log the detail on the server; show readers a plain message.
  console.error('[recipes]', error.message)
  throw createError({ statusCode: 500, statusMessage: 'Recipes could not be loaded' })
}

/** Visible recipes, best first. RLS hides hidden rows from the anon key. */
export function useRecipeList(options: { limit?: number, key?: string } = {}) {
  const client = useSupabaseClient<Database>()
  const limit = options.limit ?? 12

  return useAsyncData(options.key ?? `recipes:top:${limit}`, async () => {
    const { data, error } = await client
      .from('recipes')
      .select(CARD_FIELDS)
      .order('score', { ascending: false, nullsFirst: false })
      .limit(limit)
    if (error) fail(error)
    return data satisfies RecipeCardData[]
  })
}

/** Filtered, sorted, paginated recipes for the index, meal and cuisine pages. */
export function useRecipeSearch(filters: MaybeRefOrGetter<RecipeFilters>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(
    () => `recipes:search:${JSON.stringify(toValue(filters))}`,
    async () => {
      const f = toValue(filters)
      let query = client.from('recipes').select(CARD_FIELDS, { count: 'exact' })

      if (f.meal) query = query.contains('meal_types', [f.meal])
      if (f.cuisine) query = query.eq('cuisine', f.cuisine)
      if (f.dish) query = query.contains('dishes', [f.dish])
      if (f.protein) query = query.contains('proteins', [f.protein])
      if (f.maxCarbs !== null) query = query.lte('net_carbs_g', f.maxCarbs)
      if (f.maxTime !== null) query = query.lte('total_time_min', f.maxTime)

      if (f.sort === 'carbs') query = query.order('net_carbs_g', { ascending: true, nullsFirst: false })
      else if (f.sort === 'time') query = query.order('total_time_min', { ascending: true, nullsFirst: false })
      query = query.order('score', { ascending: false, nullsFirst: false }).order('id')

      const from = (f.page - 1) * PAGE_SIZE
      const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1)
      if (error) fail(error)
      return { recipes: data satisfies RecipeCardData[], total: count ?? 0 }
    },
    { watch: [() => toValue(filters)] },
  )
}

export function useRecipe(slug: MaybeRefOrGetter<string>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(() => `recipe:${toValue(slug)}`, async () => {
    const { data, error } = await client
      .from('recipes')
      .select('*, source:sources(name, base_url)')
      .eq('slug', toValue(slug))
      .maybeSingle()
    if (error) fail(error)
    return data satisfies RecipeDetail | null
  })
}

/** Other recipes in the same cuisine, best first. */
export function useRelatedRecipes(recipe: MaybeRefOrGetter<{ id: string, cuisine: Cuisine } | null>, limit = 4) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(
    () => `recipes:related:${toValue(recipe)?.id}`,
    async () => {
      const r = toValue(recipe)
      if (!r) return []
      const { data, error } = await client
        .from('recipes')
        .select(CARD_FIELDS)
        .eq('cuisine', r.cuisine)
        .neq('id', r.id)
        .order('score', { ascending: false, nullsFirst: false })
        .limit(limit)
      if (error) fail(error)
      return data satisfies RecipeCardData[]
    },
  )
}

/** The best recipes for each Takeout cuisine. */
export function useTakeout(perCuisine = 4) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(`takeout:${perCuisine}`, async () => {
    const results = await Promise.all(TAKEOUT_CUISINES.map(cuisine =>
      client
        .from('recipes')
        .select(CARD_FIELDS)
        .eq('cuisine', cuisine)
        .order('score', { ascending: false, nullsFirst: false })
        .limit(perCuisine),
    ))
    return TAKEOUT_CUISINES.map((cuisine, i) => {
      const { data, error } = results[i]!
      if (error) fail(error)
      return { cuisine, recipes: data satisfies RecipeCardData[] }
    })
  })
}
