import type { FoodHit } from '#shared/utils/nutrition'

/**
 * Food search for the carb calculator. Debounced, and an answer that arrives after a newer
 * query has been typed is dropped, so results always match what's in the box.
 */
export function useFoodSearch(query: Ref<string>) {
  const basic = ref<FoodHit[]>([])
  const branded = ref<FoodHit[]>([])
  const status = ref<'idle' | 'loading' | 'done' | 'error'>('idle')
  let latest = 0

  watchDebounced(query, async (raw) => {
    const q = raw.trim()
    const ticket = ++latest
    if (q.length < 2) {
      basic.value = []
      branded.value = []
      status.value = 'idle'
      return
    }
    status.value = 'loading'
    try {
      const r = await $fetch('/api/foods/search', { query: { q } })
      if (ticket !== latest) return
      basic.value = r.basic
      branded.value = r.branded
      status.value = 'done'
    }
    catch {
      if (ticket !== latest) return
      basic.value = []
      branded.value = []
      status.value = 'error'
    }
  }, { debounce: 300 })

  return { basic, branded, status }
}
