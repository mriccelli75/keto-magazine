import { cuisineByValue, MEALS, type Cuisine, type MealType } from './taxonomy'

/** One step in a breadcrumb trail. The last step is the current page and has no link. */
export interface Crumb {
  label: string
  to?: string
}

export const RECIPES_CRUMB: Crumb = { label: 'Recipes', to: '/recipes' }

/**
 * The category a recipe sits under: its cuisine, or for "other" cuisine its first meal type.
 * Cuisine comes first because it's the one value a recipe has exactly one of.
 */
export function recipeCategory(recipe: { cuisine: Cuisine, meal_types: readonly MealType[] }): Crumb | null {
  const cuisine = cuisineByValue(recipe.cuisine)
  if (cuisine && cuisine.value !== 'other') return { label: cuisine.label, to: `/cuisine/${cuisine.value}` }
  const meal = MEALS.find(m => recipe.meal_types.includes(m.value))
  return meal ? { label: meal.plural, to: `/recipes/${meal.slug}` } : null
}
