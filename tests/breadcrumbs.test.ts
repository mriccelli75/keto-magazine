import { describe, expect, it } from 'vitest'
import { recipeCategory } from '../app/utils/breadcrumbs'

describe('recipeCategory', () => {
  it('uses the cuisine when there is one', () => {
    expect(recipeCategory({ cuisine: 'chinese', meal_types: ['dinner'] })).toEqual({ label: 'Chinese', to: '/cuisine/chinese' })
  })

  it('falls back to the first meal type, in menu order, for "other" cuisine', () => {
    expect(recipeCategory({ cuisine: 'other', meal_types: ['dessert', 'breakfast'] })).toEqual({ label: 'Breakfast', to: '/recipes/breakfast' })
    expect(recipeCategory({ cuisine: 'other', meal_types: ['snack'] })).toEqual({ label: 'Snacks', to: '/recipes/snacks' })
  })

  it('returns null when there is no category', () => {
    expect(recipeCategory({ cuisine: 'other', meal_types: [] })).toBeNull()
  })
})
