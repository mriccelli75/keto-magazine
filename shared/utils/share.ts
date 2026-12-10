/**
 * The "Copy link to this meal" format: the meal as compact JSON, base64url-encoded into ?m=.
 *
 * A link is untrusted input, so decodeMeal() rebuilds the meal field by field within fixed limits
 * and returns null for anything malformed. Nothing from a link is ever rendered as HTML.
 */
import { NUTRIENT_KEYS, ZERO, type Ingredient, type Meal, type MealPart, type Nutrients } from './nutrition'

export const LIMITS = { parts: 8, items: 30, servings: 24, grams: 5000, name: 40, customServings: 50, nutrient: 2000 } as const

// Short keys keep links short: [fdcId, grams, measure?] or {n, s, v: [6 numbers]}.
type WireItem = [number, number] | [number, number, string] | { n: string, s: number, v: number[] }
interface WireMeal { s: number, p: { n: string, i: WireItem[] }[] }

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): string | null {
  if (!/^[A-Za-z0-9_-]{1,8000}$/.test(s)) return null
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)))
  }
  catch {
    return null
  }
}

export function encodeMeal(meal: Meal): string {
  const wire: WireMeal = {
    s: meal.servings,
    p: meal.parts.map(part => ({
      n: part.name,
      i: part.items.map((item): WireItem => item.kind === 'fdc'
        ? (item.measure ? [item.fdcId, item.grams, item.measure] : [item.fdcId, item.grams])
        : { n: item.name, s: item.servings, v: NUTRIENT_KEYS.map(k => item.perServing[k]) }),
    })),
  }
  return toBase64Url(JSON.stringify(wire))
}

const isNum = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

const cleanText = (v: unknown, max: number): string | null =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : null

function decodeItem(raw: unknown): Ingredient | null {
  if (Array.isArray(raw)) {
    const [id, grams, measure] = raw as unknown[]
    if (!Number.isInteger(id) || !isNum(id, 1, 1e9) || !isNum(grams, 0, LIMITS.grams)) return null
    const m = measure === undefined ? null : cleanText(measure, 60)
    return { kind: 'fdc', fdcId: id, grams, measure: m || null }
  }
  if (raw && typeof raw === 'object') {
    const { n, s, v } = raw as Record<string, unknown>
    const name = cleanText(n, LIMITS.name)
    if (!name || !isNum(s, 0, LIMITS.customServings) || !Array.isArray(v) || v.length !== NUTRIENT_KEYS.length) return null
    const perServing: Nutrients = { ...ZERO }
    for (const [i, k] of NUTRIENT_KEYS.entries()) {
      const value = v[i]
      if (!isNum(value, 0, LIMITS.nutrient)) return null
      perServing[k] = value
    }
    return { kind: 'custom', name, servings: s, perServing }
  }
  return null
}

export function decodeMeal(encoded: string): Meal | null {
  const text = fromBase64Url(encoded)
  if (!text) return null
  let wire: unknown
  try {
    wire = JSON.parse(text)
  }
  catch {
    return null
  }
  if (!wire || typeof wire !== 'object') return null
  const { s, p } = wire as Record<string, unknown>
  if (!Number.isInteger(s) || !isNum(s, 1, LIMITS.servings)) return null
  if (!Array.isArray(p) || p.length === 0 || p.length > LIMITS.parts) return null

  const parts: MealPart[] = []
  let count = 0
  for (const rawPart of p) {
    if (!rawPart || typeof rawPart !== 'object') return null
    const { n, i } = rawPart as Record<string, unknown>
    const name = cleanText(n, LIMITS.name)
    if (name === null || !Array.isArray(i)) return null
    const items: Ingredient[] = []
    for (const rawItem of i) {
      if (++count > LIMITS.items) return null
      const item = decodeItem(rawItem)
      if (!item) return null
      items.push(item)
    }
    parts.push({ name: name || 'Part', items })
  }
  return { servings: s, parts }
}
