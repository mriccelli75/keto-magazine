import type { Database, Tables } from '~~/types/database.types'

/** The fields a recipe card needs. Metadata only: we never store or show another site's recipe text. */
const CARD_FIELDS = 'id, slug, title, image_url, net_carbs_g, rating, review_count, total_time_min, cuisine, meal_types, source:sources(name)' as const

export type RecipeCardData = Pick<
  Tables<'recipes'>,
  'id' | 'slug' | 'title' | 'image_url' | 'net_carbs_g' | 'rating' | 'review_count' | 'total_time_min' | 'cuisine' | 'meal_types'
> & { source: { name: string } | null }

interface RecipeListOptions {
  limit?: number
}

/** Visible recipes, best-rated first. RLS hides hidden rows from the anon key. */
export function useRecipeList(options: RecipeListOptions = {}) {
  const client = useSupabaseClient<Database>()
  const limit = options.limit ?? 12

  return useAsyncData(`recipes:list:${limit}`, async () => {
    const { data, error } = await client
      .from('recipes')
      .select(CARD_FIELDS)
      .order('rating', { ascending: false, nullsFirst: false })
      .order('review_count', { ascending: false })
      .limit(limit)

    if (error) throw createError({ statusCode: 500, statusMessage: error.message })
    return data satisfies RecipeCardData[]
  })
}
