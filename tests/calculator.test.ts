import { describe, expect, it } from 'vitest'
import {
  type Food, type Meal, ZERO, formatGrams, ingredientNutrients, mealNutrients, netCarbs, partNutrients,
  perServing, rounded,
} from '../shared/utils/nutrition'
import { LIMITS, decodeMeal, encodeMeal } from '../shared/utils/share'

const almondFlour: Food = {
  fdcId: 1, name: 'Almond flour', brand: null, measures: [],
  per100g: { carbs: 16.2, fiber: 9.3, sugarAlcohols: 0, protein: 26.2, fat: 50.2, kcal: 622 },
}
const mozzarella: Food = {
  fdcId: 2, name: 'Mozzarella', brand: null, measures: [{ label: '1 cup, shredded', grams: 112 }],
  per100g: { carbs: 2.2, fiber: 0, sugarAlcohols: 0, protein: 22.2, fat: 22.4, kcal: 300 },
}
const foods = new Map([[1, almondFlour], [2, mozzarella]])

const crust: Meal = {
  servings: 4,
  parts: [
    { name: 'Crust', items: [
      { kind: 'fdc', fdcId: 1, grams: 96, measure: null },
      { kind: 'fdc', fdcId: 2, grams: 224, measure: '1 cup, shredded' },
    ] },
    { name: 'Toppings', items: [
      { kind: 'custom', name: 'Sugar-free BBQ sauce', servings: 2,
        perServing: { carbs: 4, fiber: 1, sugarAlcohols: 2, protein: 0, fat: 0, kcal: 15 } },
    ] },
  ],
}

describe('nutrition maths', () => {
  it('scales per-100 g values by weight', () => {
    const n = ingredientNutrients({ kind: 'fdc', fdcId: 1, grams: 50, measure: null }, foods)!
    expect(n.carbs).toBeCloseTo(8.1)
    expect(n.fiber).toBeCloseTo(4.65)
    expect(n.kcal).toBeCloseTo(311)
  })

  it('returns null for a food whose details have not loaded', () => {
    expect(ingredientNutrients({ kind: 'fdc', fdcId: 99, grams: 50, measure: null }, foods)).toBeNull()
  })

  it('multiplies custom foods by servings', () => {
    const n = partNutrients(crust.parts[1]!, foods)
    expect(n).toMatchObject({ carbs: 8, fiber: 2, sugarAlcohols: 4, kcal: 30 })
    expect(netCarbs(n)).toBe(2)
  })

  it('adds up a meal and divides it into servings', () => {
    const meal = mealNutrients(crust, foods)
    // carbs: 15.552 + 4.928 + 8 = 28.48; fibre 8.928 + 2; sugar alcohols 4
    expect(meal.carbs).toBeCloseTo(28.48)
    expect(netCarbs(meal)).toBeCloseTo(13.552)
    const each = rounded(perServing(meal, crust.servings))
    expect(each.carbs).toBe(7.1)
    expect(netCarbs(perServing(meal, 4))).toBeCloseTo(3.388)
  })

  it('never shows negative net carbs', () => {
    expect(netCarbs({ ...ZERO, carbs: 2, fiber: 5 })).toBe(0)
  })

  it('formats grams for display', () => {
    expect(formatGrams(12)).toBe('12')
    expect(formatGrams(2.75)).toBe('2.8')
    expect(formatGrams(0.04)).toBe('0')
  })
})

describe('share links', () => {
  it('round-trips a meal', () => {
    expect(decodeMeal(encodeMeal(crust))).toEqual(crust)
  })

  it('handles names with accents and emoji', () => {
    const meal: Meal = { servings: 1, parts: [{ name: 'Crème 🍕', items: [] }] }
    expect(decodeMeal(encodeMeal(meal))).toEqual(meal)
  })

  const enc = (v: unknown) => btoa(JSON.stringify(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

  it.each([
    ['empty', ''],
    ['not base64', '<script>alert(1)</script>'],
    ['not JSON', enc('nope').slice(1)],
    ['no parts', enc({ s: 1, p: [] })],
    ['servings out of range', enc({ s: 0, p: [{ n: 'A', i: [] }] })],
    ['fractional servings', enc({ s: 1.5, p: [{ n: 'A', i: [] }] })],
    ['too many parts', enc({ s: 1, p: Array.from({ length: LIMITS.parts + 1 }, () => ({ n: 'A', i: [] })) })],
    ['too many items', enc({ s: 1, p: [{ n: 'A', i: Array.from({ length: LIMITS.items + 1 }, () => [1, 10]) }] })],
    ['negative grams', enc({ s: 1, p: [{ n: 'A', i: [[1, -5]] }] })],
    ['huge grams', enc({ s: 1, p: [{ n: 'A', i: [[1, 1e9]] }] })],
    ['bad food id', enc({ s: 1, p: [{ n: 'A', i: [['1; drop table', 10]] }] })],
    ['custom food with a bad value', enc({ s: 1, p: [{ n: 'A', i: [{ n: 'X', s: 1, v: [1, 2, 3, 4, 5, 'x'] }] }] })],
    ['custom food missing values', enc({ s: 1, p: [{ n: 'A', i: [{ n: 'X', s: 1, v: [1] }] }] })],
  ])('rejects %s', (_, link) => {
    expect(decodeMeal(link)).toBeNull()
  })

  it('trims long names and strips control characters', () => {
    const meal = decodeMeal(enc({ s: 2, p: [{ n: `${'a'.repeat(100)}\u0007`, i: [] }], extra: 'ignored' }))
    expect(meal?.parts[0]?.name).toBe('a'.repeat(LIMITS.name))
    expect(meal).not.toHaveProperty('extra')
  })
})
