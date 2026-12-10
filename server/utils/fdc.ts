/**
 * USDA FoodData Central client. Server-only: the API key never reaches the browser.
 *
 * The key goes in the X-Api-Key header, not the query string, so it can't show up in a logged
 * URL or an error message. Responses are trimmed to the few fields the calculator uses.
 * Data: USDA FoodData Central (public domain), https://fdc.nal.usda.gov
 */
import type { Food, FoodHit, Measure, Nutrients } from '#shared/utils/nutrition'

const API = 'https://api.nal.usda.gov/fdc/v1'

/** FDC nutrient ids, with fallbacks for data types that report a different id. */
const IDS = {
  carbs: [1005, 1050],
  fiber: [1079],
  protein: [1003],
  fat: [1004],
  kcal: [1008, 2047, 2048],
} as const

interface SearchFood {
  fdcId: number
  description: string
  dataType: string
  brandName?: string
  brandOwner?: string
}

interface DetailNutrient { nutrient?: { id?: number }, amount?: number }
interface DetailPortion {
  amount?: number
  gramWeight?: number
  modifier?: string
  portionDescription?: string
  measureUnit?: { name?: string }
}
interface DetailFood {
  fdcId: number
  description: string
  dataType: string
  brandName?: string
  brandOwner?: string
  foodNutrients?: DetailNutrient[]
  foodPortions?: DetailPortion[]
  servingSize?: number
  servingSizeUnit?: string
  householdServingFullText?: string
}

/** GET for a food, POST with a JSON body for searches (data type names like "Survey (FNDDS)"
 *  in a query string are rejected by FDC's front-end server some of the time). */
async function fdc<T>(path: string, body?: Record<string, unknown>): Promise<T> {
  const key = useRuntimeConfig().fdcApiKey || 'DEMO_KEY'
  try {
    return await $fetch<T>(`${API}${path}`, {
      method: body ? 'POST' : 'GET',
      body,
      headers: { 'X-Api-Key': key },
      timeout: 10_000,
      retry: 0,
    })
  }
  catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    console.error(`[fdc] ${path} failed${status ? ` (${status})` : ''}`)
    if (status === 404) throw createError({ statusCode: 404, statusMessage: 'Food not found' })
    throw createError({ statusCode: 502, statusMessage: 'Food lookup is unavailable right now' })
  }
}

/** "MOZZARELLA STICKS" -> "Mozzarella sticks". Leaves mixed-case names alone. */
export function tidyName(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t !== t.toUpperCase()) return t
  const lower = t.toLowerCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

function brandOf(f: { brandName?: string, brandOwner?: string }): string | null {
  const b = f.brandName || f.brandOwner
  return b ? tidyName(b) : null
}

/** Basic foods first, then branded products, as two short lists. */
export async function searchFoods(q: string): Promise<{ basic: FoodHit[], branded: FoodHit[] }> {
  const run = (dataType: string[], pageSize: number) =>
    fdc<{ foods?: SearchFood[] }>('/foods/search', { query: q, dataType, pageSize })
  const [basic, branded] = await Promise.all([
    run(['Foundation', 'SR Legacy', 'Survey (FNDDS)'], 8),
    run(['Branded'], 7),
  ])
  const hit = (f: SearchFood): FoodHit => ({
    fdcId: f.fdcId, name: tidyName(f.description), brand: brandOf(f), branded: f.dataType === 'Branded',
  })
  return { basic: (basic.foods ?? []).map(hit), branded: (branded.foods ?? []).map(hit) }
}

function nutrientsPer100g(list: DetailNutrient[]): Nutrients {
  const amounts = new Map<number, number>()
  for (const n of list) {
    if (n.nutrient?.id !== undefined && typeof n.amount === 'number') amounts.set(n.nutrient.id, n.amount)
  }
  const pick = (ids: readonly number[]) => {
    for (const id of ids) {
      const v = amounts.get(id)
      if (v !== undefined) return Math.max(0, v)
    }
    return 0
  }
  return {
    carbs: pick(IDS.carbs), fiber: pick(IDS.fiber), sugarAlcohols: 0,
    protein: pick(IDS.protein), fat: pick(IDS.fat), kcal: pick(IDS.kcal),
  }
}

function measuresOf(f: DetailFood): Measure[] {
  const out: Measure[] = []
  for (const p of f.foodPortions ?? []) {
    if (!p.gramWeight || p.gramWeight <= 0) continue
    const unit = p.measureUnit?.name
    if (unit === 'RACC') continue // a regulatory reference amount, not a household measure
    const label = p.portionDescription && p.portionDescription !== 'Quantity not specified'
      ? p.portionDescription
      : [p.amount ?? 1, unit && unit !== 'undetermined' ? unit : '', p.modifier ?? ''].join(' ')
    const clean = label.replace(/\s+/g, ' ').trim()
    if (clean) out.push({ label: clean.slice(0, 60), grams: Math.round(p.gramWeight * 10) / 10 })
  }
  // Branded foods: the label serving, when it's given in grams.
  if (f.servingSize && f.servingSize > 0 && /^(g|grm)$/i.test(f.servingSizeUnit ?? '')) {
    const household = f.householdServingFullText ? tidyName(f.householdServingFullText) : '1 serving'
    out.unshift({ label: household.slice(0, 50), grams: Math.round(f.servingSize * 10) / 10 })
  }
  const seen = new Set<string>()
  return out.filter(m => !seen.has(m.label) && seen.add(m.label)).slice(0, 8)
}

export async function getFood(fdcId: number): Promise<Food> {
  const f = await fdc<DetailFood>(`/food/${fdcId}`)
  return {
    fdcId: f.fdcId,
    name: tidyName(f.description),
    brand: f.dataType === 'Branded' ? brandOf(f) : null,
    per100g: nutrientsPer100g(f.foodNutrients ?? []),
    measures: measuresOf(f),
  }
}
