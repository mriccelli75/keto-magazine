/**
 * Read the schema.org Recipe JSON-LD block from a recipe page.
 *
 * We keep metadata only (CLAUDE.md content rules): no ingredients, no instructions, no
 * description text. Anything not listed in RecipeMeta is ignored.
 */

export interface RecipeMeta {
  title: string
  author: string | null
  imageUrl: string | null
  rating: number | null
  reviewCount: number
  carbsG: number | null
  fiberG: number | null
  totalTimeMin: number | null
  categories: string[]
  cuisines: string[]
  publishedAt: string | null
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
type JsonObject = { [key: string]: Json }

const LD_JSON = /<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi

function isObject(v: Json | undefined): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isRecipe(node: JsonObject): boolean {
  const t = node['@type']
  return t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))
}

export function findRecipe(node: Json | undefined): JsonObject | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipe(n)
      if (r) return r
    }
    return null
  }
  if (!isObject(node)) return null
  if (isRecipe(node)) return node
  for (const key of ['@graph', 'mainEntity']) {
    const r = findRecipe(node[key])
    if (r) return r
  }
  return null
}

const ENTITIES: Record<string, string> = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…',
}

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}

function text(v: Json | undefined): string | null {
  if (typeof v === 'string') {
    const t = decodeEntities(v).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
    return t || null
  }
  if (typeof v === 'number') return String(v)
  return null
}

function list(v: Json | undefined): string[] {
  const items = Array.isArray(v) ? v : [v]
  return items
    .flatMap(i => (typeof i === 'string' ? i.split(',') : []))
    .map(i => text(i))
    .filter((i): i is string => i !== null)
}

function firstName(v: Json | undefined): string | null {
  const first = Array.isArray(v) ? v[0] : v
  if (isObject(first)) return text(first.name)
  return text(first)
}

function imageUrl(v: Json | undefined): string | null {
  const first = Array.isArray(v) ? v[0] : v
  const url = isObject(first) ? text(first.url) : text(first)
  return url && /^https:\/\//i.test(url) ? url : null
}

/** "12 g", "12g", "12.5 grams", 12 -> 12. */
export function parseGrams(v: Json | undefined): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null
  if (typeof v !== 'string') return null
  const m = v.replace(',', '.').match(/(\d+(?:\.\d+)?)/)
  return m ? Number(m[1]) : null
}

function parseNumber(v: Json | undefined): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.')) : NaN
  return Number.isFinite(n) ? n : null
}

/** ISO 8601 duration to whole minutes: "PT1H30M" -> 90, "P0DT45M" -> 45. Null for zero or junk. */
export function parseIsoDuration(v: Json | undefined): number | null {
  if (typeof v !== 'string') return null
  const m = v.trim().match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i)
  if (!m) return null
  const [, d, h, min, s] = m
  const total = Number(d ?? 0) * 1440 + Number(h ?? 0) * 60 + Number(min ?? 0) + Number(s ?? 0) / 60
  return total > 0 ? Math.round(total) : null
}

/** "PASTA CARBONARA with bacon" -> "Pasta carbonara with bacon"; leaves normal titles alone. */
export function tidyTitle(title: string): string {
  const letters = title.replace(/[^a-z]/gi, '')
  if (letters && letters === letters.toUpperCase()) {
    const lower = title.toLowerCase()
    return lower.charAt(0).toUpperCase() + lower.slice(1)
  }
  return title
}

function isoDate(v: Json | undefined): string | null {
  const t = text(v)
  if (!t) return null
  const d = new Date(t)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function parseRecipe(html: string): RecipeMeta | null {
  for (const match of html.matchAll(LD_JSON)) {
    let data: Json
    try {
      data = JSON.parse(match[1]!.trim()) as Json
    } catch {
      continue
    }
    const r = findRecipe(data)
    if (!r) continue

    const title = text(r.name)
    if (!title) continue

    const rating = isObject(r.aggregateRating) ? r.aggregateRating : {}
    const nutrition = isObject(r.nutrition) ? r.nutrition : {}
    const ratingValue = parseNumber(rating.ratingValue)
    const count = parseNumber(rating.ratingCount) ?? parseNumber(rating.reviewCount) ?? 0

    return {
      title: tidyTitle(title),
      author: firstName(r.author),
      imageUrl: imageUrl(r.image),
      rating: ratingValue !== null && ratingValue > 0 && ratingValue <= 5 && count > 0 ? ratingValue : null,
      reviewCount: ratingValue !== null && count > 0 ? Math.round(count) : 0,
      carbsG: parseGrams(nutrition.carbohydrateContent),
      fiberG: parseGrams(nutrition.fiberContent),
      totalTimeMin: parseIsoDuration(r.totalTime)
        ?? sumDurations(parseIsoDuration(r.prepTime), parseIsoDuration(r.cookTime)),
      categories: list(r.recipeCategory),
      cuisines: list(r.recipeCuisine),
      publishedAt: isoDate(r.datePublished),
    }
  }
  return null
}

function sumDurations(a: number | null, b: number | null): number | null {
  return a === null && b === null ? null : (a ?? 0) + (b ?? 0)
}

/**
 * Net carbs per serving. Some sites publish net carbs in carbohydrateContent (sources.carbs_are_net),
 * others publish total carbs and fibre separately.
 */
export function netCarbs(meta: Pick<RecipeMeta, 'carbsG' | 'fiberG'>, carbsAreNet: boolean): number | null {
  if (meta.carbsG === null) return null
  const net = carbsAreNet ? meta.carbsG : meta.carbsG - (meta.fiberG ?? 0)
  return Math.max(0, Math.round(net * 10) / 10)
}
