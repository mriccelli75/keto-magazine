import type { Enums } from '~~/types/database.types'

export type MealType = Enums<'meal_type'>
export type Cuisine = Enums<'cuisine'>

/** URL slug (plural, as readers say it) -> enum value and labels. */
export const MEALS = [
  { slug: 'breakfast', value: 'breakfast', label: 'Breakfast', plural: 'Breakfast' },
  { slug: 'lunch', value: 'lunch', label: 'Lunch', plural: 'Lunch' },
  { slug: 'snacks', value: 'snack', label: 'Snack', plural: 'Snacks' },
  { slug: 'dinner', value: 'dinner', label: 'Dinner', plural: 'Dinner' },
  { slug: 'desserts', value: 'dessert', label: 'Dessert', plural: 'Desserts' },
] as const satisfies readonly { slug: string, value: MealType, label: string, plural: string }[]

export const CUISINES = [
  { value: 'chinese', label: 'Chinese' },
  { value: 'italian', label: 'Italian' },
  { value: 'mexican', label: 'Mexican' },
  { value: 'american', label: 'American' },
  { value: 'mediterranean', label: 'Mediterranean' },
  { value: 'asian', label: 'Asian' },
  { value: 'other', label: 'Other' },
] as const satisfies readonly { value: Cuisine, label: string }[]

/** The Takeout, Made Keto column. */
export const TAKEOUT_CUISINES = ['chinese', 'italian', 'mexican'] as const satisfies readonly Cuisine[]

export const CARB_LIMITS = [3, 5, 10] as const
export const TIME_LIMITS = [30, 60] as const
export const SORTS = [
  { value: 'top', label: 'Top rated' },
  { value: 'carbs', label: 'Fewest carbs' },
  { value: 'time', label: 'Quickest' },
] as const

export type SortValue = (typeof SORTS)[number]['value']

export interface RecipeFilters {
  meal: MealType | null
  cuisine: Cuisine | null
  maxCarbs: number | null
  maxTime: number | null
  sort: SortValue
  page: number
}

/** Query parameters that change recipe-list output. Also used for the ISR cache key. */
export const RECIPE_QUERY_KEYS = ['cuisine', 'carbs', 'time', 'sort', 'page'] as const

export function mealBySlug(slug: string) {
  return MEALS.find(m => m.slug === slug) ?? null
}

export function mealByValue(value: MealType) {
  return MEALS.find(m => m.value === value)!
}

export function cuisineByValue(value: string) {
  return CUISINES.find(c => c.value === value) ?? null
}

function one(v: unknown): string | null {
  const s = Array.isArray(v) ? v[0] : v
  return typeof s === 'string' ? s : null
}

/** Read filters from a route query, ignoring anything invalid. */
export function parseRecipeQuery(query: Record<string, unknown>): Omit<RecipeFilters, 'meal'> {
  const cuisine = cuisineByValue(one(query.cuisine) ?? '')?.value ?? null
  const carbs = Number(one(query.carbs))
  const time = Number(one(query.time))
  const sort = SORTS.find(s => s.value === one(query.sort))?.value ?? 'top'
  const page = Math.max(1, Math.floor(Number(one(query.page)) || 1))
  return {
    cuisine,
    maxCarbs: (CARB_LIMITS as readonly number[]).includes(carbs) ? carbs : null,
    maxTime: (TIME_LIMITS as readonly number[]).includes(time) ? time : null,
    sort,
    page,
  }
}
