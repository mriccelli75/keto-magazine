import type { Database } from '~~/types/database.types'
import {
  SAVED_STORAGE_KEY, addSaved, mergeSaved, parseSaved, removeSaved, serializeSaved, type SavedItem,
} from '#shared/utils/saved'
import { CARD_FIELDS, type RecipeCardData } from '~/composables/useRecipes'

/**
 * The reader's saved recipes. The list lives in this browser's localStorage: there are no reader
 * accounts. The server always renders the list as empty; app/plugins/saved.client.ts loads it
 * once the page has hydrated, so the first paint matches the server HTML.
 */
export function useSavedRecipes() {
  const items = useState<SavedItem[]>('saved-recipes', () => [])
  /** False until the list has been read from storage. Before that, "nothing saved" isn't known yet. */
  const ready = useState('saved-recipes-ready', () => false)

  /** Read the list from storage. Safe to call again: it just re-reads. */
  function load() {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(SAVED_STORAGE_KEY)
    }
    catch {
      // Storage blocked: start with an empty list.
    }
    items.value = parseSaved(raw)
    ready.value = true
  }

  /** The list to change. A click before the plugin has loaded it loads it first, so nothing is overwritten. */
  function current() {
    if (!ready.value) load()
    return items.value
  }

  function commit(next: SavedItem[]) {
    if (next === items.value) return
    items.value = next
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, serializeSaved(next))
    }
    catch {
      // Storage full or blocked: the list works for this visit but won't be remembered.
    }
  }

  const ids = computed(() => new Set(items.value.map(i => i.id)))

  return {
    items: readonly(items),
    ready: readonly(ready),
    count: computed(() => items.value.length),
    isSaved: (id: string) => ids.value.has(id),
    toggle(id: string) {
      const list = current()
      commit(list.some(i => i.id === id) ? removeSaved(list, id) : addSaved(list, id, Date.now()))
    },
    remove: (id: string) => commit(removeSaved(current(), id)),
    removeMany: (drop: readonly string[]) => commit(current().filter(i => !drop.includes(i.id))),
    saveAll: (list: readonly string[]) => commit(mergeSaved(current(), [...list], Date.now())),
    load,
  }
}

/**
 * Card data for a list of recipe ids, in the same order. Runs in the browser only, because the
 * list comes from localStorage or a share link. Ids that RLS hides (a recipe taken down) or that
 * no longer exist come back in `missing`.
 */
export function useRecipesByIds(ids: MaybeRefOrGetter<readonly string[]>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(
    () => `recipes:ids:${toValue(ids).join(',')}`,
    async () => {
      const list = toValue(ids)
      if (!list.length) return { recipes: [], missing: [] }
      const { data, error } = await client.from('recipes').select(CARD_FIELDS).in('id', [...list])
      if (error) {
        console.error('[saved]', error.message)
        throw createError({ statusCode: 500, statusMessage: 'Saved recipes could not be loaded' })
      }
      const byId = new Map((data satisfies RecipeCardData[]).map(r => [r.id, r]))
      return {
        recipes: list.flatMap(id => byId.get(id) ?? []),
        missing: list.filter(id => !byId.has(id)),
      }
    },
    { server: false, watch: [() => toValue(ids)] },
  )
}
