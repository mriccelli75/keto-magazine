/**
 * Carb calculator maths. Pure functions shared by the page and the food API routes.
 *
 * Net carbs = total carbs − fibre − sugar alcohols, never below zero. USDA data has no sugar
 * alcohols, so they only come from foods a reader types in themselves.
 */

export interface Nutrients {
  carbs: number
  fiber: number
  sugarAlcohols: number
  protein: number
  fat: number
  kcal: number
}

export const NUTRIENT_KEYS = ['carbs', 'fiber', 'sugarAlcohols', 'protein', 'fat', 'kcal'] as const satisfies readonly (keyof Nutrients)[]

export const ZERO: Nutrients = { carbs: 0, fiber: 0, sugarAlcohols: 0, protein: 0, fat: 0, kcal: 0 }

/** A household measure for a food, e.g. "1 cup" = 128 g. */
export interface Measure {
  label: string
  grams: number
}

/** A USDA food as our API returns it: nutrients per 100 g plus its measures. */
export interface Food {
  fdcId: number
  name: string
  brand: string | null
  per100g: Nutrients
  measures: Measure[]
}

/** A search result: just enough to show and pick a food. */
export interface FoodHit {
  fdcId: number
  name: string
  brand: string | null
  branded: boolean
}

/** One line of a meal: a USDA food by weight, or a food the reader typed in per serving. */
export type Ingredient =
  | { kind: 'fdc', fdcId: number, grams: number, measure: string | null }
  | { kind: 'custom', name: string, servings: number, perServing: Nutrients }

export interface MealPart {
  name: string
  items: Ingredient[]
}

export interface Meal {
  servings: number
  parts: MealPart[]
}

export const GRAMS_PER_OUNCE = 28.3495

const round1 = (n: number) => Math.round(n * 10) / 10

export function scale(n: Nutrients, factor: number): Nutrients {
  const out = { ...ZERO }
  for (const k of NUTRIENT_KEYS) out[k] = n[k] * factor
  return out
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  const out = { ...ZERO }
  for (const n of list) for (const k of NUTRIENT_KEYS) out[k] += n[k]
  return out
}

export function netCarbs(n: Nutrients): number {
  return Math.max(0, n.carbs - n.fiber - n.sugarAlcohols)
}

/** Nutrients for one ingredient. Null for a USDA food whose details haven't loaded. */
export function ingredientNutrients(item: Ingredient, foods: ReadonlyMap<number, Food>): Nutrients | null {
  if (item.kind === 'custom') return scale(item.perServing, item.servings)
  const food = foods.get(item.fdcId)
  return food ? scale(food.per100g, item.grams / 100) : null
}

export function partNutrients(part: MealPart, foods: ReadonlyMap<number, Food>): Nutrients {
  return sumNutrients(part.items.map(i => ingredientNutrients(i, foods) ?? ZERO))
}

export function mealNutrients(meal: Meal, foods: ReadonlyMap<number, Food>): Nutrients {
  return sumNutrients(meal.parts.map(p => partNutrients(p, foods)))
}

export function perServing(n: Nutrients, servings: number): Nutrients {
  return scale(n, 1 / Math.max(1, servings))
}

/** Display rounding: grams to one decimal, calories to a whole number. */
export function rounded(n: Nutrients): Nutrients {
  const out = { ...ZERO }
  for (const k of NUTRIENT_KEYS) out[k] = k === 'kcal' ? Math.round(n[k]) : round1(n[k])
  return out
}

/** "12.0" -> "12", "2.75" -> "2.8" */
export function formatGrams(g: number): string {
  const r = round1(g)
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}
