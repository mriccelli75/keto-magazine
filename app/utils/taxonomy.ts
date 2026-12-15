import type { Enums } from '~~/types/database.types'

export type MealType = Enums<'meal_type'>
export type Cuisine = Enums<'cuisine'>
export type Protein = Enums<'protein'>
export type Dish = Enums<'dish'>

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

/** Tagged from the title by the database (title_dishes); a recipe can have several. */
export const DISHES = [
  { value: 'pizza', label: 'Pizza' },
  { value: 'pasta', label: 'Pasta' },
  { value: 'tacos', label: 'Tacos' },
  { value: 'casseroles', label: 'Casseroles' },
  { value: 'soups', label: 'Soups' },
  { value: 'salads', label: 'Salads' },
  { value: 'bowls', label: 'Bowls' },
  { value: 'rice', label: 'Rice' },
  { value: 'burgers', label: 'Burgers' },
  { value: 'bread', label: 'Bread' },
] as const satisfies readonly { value: Dish, label: string }[]

/** Tagged from the title by the database (title_proteins); a recipe can have several, or none. */
export const PROTEINS = [
  { value: 'chicken', label: 'Chicken' },
  { value: 'beef', label: 'Beef' },
  { value: 'pork', label: 'Pork' },
  { value: 'seafood', label: 'Seafood' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'vegetarian', label: 'Vegetarian' },
] as const satisfies readonly { value: Protein, label: string }[]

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
  dish: Dish | null
  protein: Protein | null
  maxCarbs: number | null
  maxTime: number | null
  sort: SortValue
  page: number
}

/** Query parameters that change recipe-list output. Also used for the ISR cache key. */
export const RECIPE_QUERY_KEYS = ['cuisine', 'dish', 'protein', 'carbs', 'time', 'sort', 'page'] as const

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
  const dish = DISHES.find(d => d.value === one(query.dish))?.value ?? null
  const protein = PROTEINS.find(p => p.value === one(query.protein))?.value ?? null
  const carbs = Number(one(query.carbs))
  const time = Number(one(query.time))
  const sort = SORTS.find(s => s.value === one(query.sort))?.value ?? 'top'
  const page = Math.max(1, Math.floor(Number(one(query.page)) || 1))
  return {
    cuisine,
    dish,
    protein,
    maxCarbs: (CARB_LIMITS as readonly number[]).includes(carbs) ? carbs : null,
    maxTime: (TIME_LIMITS as readonly number[]).includes(time) ? time : null,
    sort,
    page,
  }
}
