import type { Database } from '~~/types/database.types'
import { cleanSearchQuery } from '#shared/utils/search'

export type RecipeSuggestion = { id: string, slug: string, title: string, image_url: string | null, net_carbs_g: number | null }

/** How many recipes the search panel suggests while typing. */
export const SUGGESTION_LIMIT = 5

/**
 * Recipe suggestions for the search panel, as the reader types. Debounced, and an answer that
 * arrives after a newer query has been typed is dropped, so the list always matches the box.
 * Browser only: uses the anon key, and RLS hides hidden recipes.
 */
export function useSearchSuggestions(query: Ref<string>) {
  const client = useSupabaseClient<Database>()
  const recipes = ref<RecipeSuggestion[]>([])
  const status = ref<'idle' | 'loading' | 'done' | 'error'>('idle')
  let latest = 0

  watchDebounced(query, async (raw) => {
    const q = cleanSearchQuery(raw)
    const ticket = ++latest
    if (q.length < 2) {
      recipes.value = []
      status.value = 'idle'
      return
    }
    status.value = 'loading'
    const { data, error } = await client.rpc('search_recipes', { q, max_results: SUGGESTION_LIMIT })
    if (ticket !== latest) return
    if (error) {
      console.error('[search suggestions]', error.message)
      recipes.value = []
      status.value = 'error'
      return
    }
    recipes.value = data.map(({ id, slug, title, image_url, net_carbs_g }) => ({ id, slug, title, image_url, net_carbs_g }))
    status.value = 'done'
  }, { debounce: 250 })

  return { recipes, status }
}
