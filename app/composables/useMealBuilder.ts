import {
  GRAMS_PER_OUNCE, ZERO, ingredientNutrients, mealNutrients, partNutrients, perServing,
  type Food, type FoodHit, type Ingredient, type Meal, type Nutrients,
} from '#shared/utils/nutrition'
import { LIMITS, decodeMeal, encodeMeal } from '#shared/utils/share'

const STORAGE_KEY = 'keto-mag:calculator:v1'

/** How an amount is entered: grams, ounces, or one of the food's own measures (by label). */
export const OUNCES = 'oz'

const emptyMeal = (): Meal => ({ servings: 1, parts: [{ name: '', items: [] }] })

/**
 * State and maths for the carb calculator page. The meal is saved in this browser (as the same
 * validated encoding a share link uses) and can be restored from a ?m= link. Food details are
 * fetched once per food and kept in memory.
 */
export function useMealBuilder() {
  const meal = ref<Meal>(emptyMeal())
  const foods = shallowRef(new Map<number, Food>())
  const failed = ref(new Set<number>())
  const pending = new Map<number, Promise<void>>()
  const ready = ref(false)
  const restoredFromLink = ref(false)
  const route = useRoute()

  function loadFood(fdcId: number): Promise<void> {
    if (foods.value.has(fdcId)) return Promise.resolve()
    const existing = pending.get(fdcId)
    if (existing) return existing
    const p = $fetch<Food>(`/api/foods/${fdcId}`)
      .then((food) => {
        const next = new Map(foods.value)
        next.set(fdcId, food)
        foods.value = next
        if (failed.value.has(fdcId)) {
          const next = new Set(failed.value)
          next.delete(fdcId)
          failed.value = next
        }
      })
      .catch(() => {
        failed.value = new Set(failed.value).add(fdcId)
      })
      .finally(() => pending.delete(fdcId))
    pending.set(fdcId, p)
    return p
  }

  /** Try a food again after a failed lookup (for example, when the hourly limit was reached). */
  function retryFood(fdcId: number) {
    const next = new Set(failed.value)
    next.delete(fdcId)
    failed.value = next
    void loadFood(fdcId)
  }

  function loadAll() {
    for (const part of meal.value.parts) {
      for (const item of part.items) if (item.kind === 'fdc') void loadFood(item.fdcId)
    }
  }

  // Restore on the client only: the server renders the empty calculator.
  onMounted(() => {
    const fromLink = typeof route.query.m === 'string' ? decodeMeal(route.query.m) : null
    const saved = localStorage.getItem(STORAGE_KEY)
    const fromStorage = saved ? decodeMeal(saved) : null
    if (fromLink) {
      meal.value = fromLink
      restoredFromLink.value = true
      // Drop ?m= so a refresh shows the saved copy, which the reader may go on to edit.
      void navigateTo({ query: { ...route.query, m: undefined } }, { replace: true })
    }
    else if (fromStorage) {
      meal.value = fromStorage
    }
    loadAll()
    ready.value = true
  })

  watch(meal, (m) => {
    if (!ready.value) return
    try {
      localStorage.setItem(STORAGE_KEY, encodeMeal(m))
    }
    catch {
      // Storage full or blocked: the calculator still works, it just won't be remembered.
    }
  }, { deep: true })

  const itemCount = computed(() => meal.value.parts.reduce((n, p) => n + p.items.length, 0))
  const canAddItem = computed(() => itemCount.value < LIMITS.items)
  const canAddPart = computed(() => meal.value.parts.length < LIMITS.parts)

  const total = computed(() => mealNutrients(meal.value, foods.value))
  const each = computed(() => perServing(total.value, meal.value.servings))
  const partTotals = computed(() => meal.value.parts.map(p => partNutrients(p, foods.value)))
  const loading = computed(() => meal.value.parts.some(p => p.items.some(i =>
    i.kind === 'fdc' && !foods.value.has(i.fdcId) && !failed.value.has(i.fdcId))))

  function itemNutrients(item: Ingredient): Nutrients | null {
    return ingredientNutrients(item, foods.value)
  }

  /** Grams in one of the given unit, for an ingredient's food. */
  function unitGrams(fdcId: number, unit: string | null): number {
    if (unit === null) return 1
    if (unit === OUNCES) return GRAMS_PER_OUNCE
    return foods.value.get(fdcId)?.measures.find(m => m.label === unit)?.grams ?? 1
  }

  function addPart() {
    if (canAddPart.value) meal.value.parts.push({ name: '', items: [] })
  }

  function removePart(index: number) {
    if (meal.value.parts.length > 1) meal.value.parts.splice(index, 1)
  }

  async function addFood(partIndex: number, hit: FoodHit) {
    const part = meal.value.parts[partIndex]
    if (!part || !canAddItem.value) return
    part.items.push({ kind: 'fdc', fdcId: hit.fdcId, grams: 100, measure: null })
    const item = part.items[part.items.length - 1]!
    await loadFood(hit.fdcId)
    // Start with one of the food's own measures (a slice, a cup) when it has one, unless the
    // reader has already changed the amount.
    const first = foods.value.get(hit.fdcId)?.measures[0]
    if (first && item.kind === 'fdc' && item.grams === 100 && item.measure === null) {
      item.grams = first.grams
      item.measure = first.label
    }
  }

  function addCustom(partIndex: number, food: Extract<Ingredient, { kind: 'custom' }>) {
    const part = meal.value.parts[partIndex]
    if (part && canAddItem.value) part.items.push(food)
  }

  function removeItem(partIndex: number, itemIndex: number) {
    meal.value.parts[partIndex]?.items.splice(itemIndex, 1)
  }

  function setServings(n: number) {
    meal.value.servings = Math.min(LIMITS.servings, Math.max(1, Math.round(n) || 1))
  }

  function startOver() {
    meal.value = emptyMeal()
    restoredFromLink.value = false
  }

  function shareUrl(): string {
    const url = new URL(window.location.href)
    url.search = ''
    url.hash = ''
    url.searchParams.set('m', encodeMeal(meal.value))
    return url.toString()
  }

  async function copyLink(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(shareUrl())
      return true
    }
    catch {
      return false
    }
  }

  return {
    meal, foods, failed, ready, loading, restoredFromLink,
    total, each, partTotals, itemCount, canAddItem, canAddPart,
    itemNutrients, unitGrams, retryFood, addPart, removePart, addFood, addCustom, removeItem,
    setServings, startOver, shareUrl, copyLink, zero: ZERO,
  }
}

export type MealBuilder = ReturnType<typeof useMealBuilder>
