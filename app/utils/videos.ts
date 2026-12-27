import { CUISINES, DISHES, mealBySlug, type Cuisine, type Dish, type MealType } from './taxonomy'

/** Videos added per "Load more videos" press on /videos. */
export const VIDEO_PAGE_SIZE = 12

/** Largest ?show= honoured, so a hand-edited URL can't ask for an unbounded query. */
export const VIDEO_SHOW_MAX = 480

/**
 * Reads ?show= on /videos: how many videos to render on arrival. Rounds up to a whole
 * number of pages, so every count maps to one cached page; anything invalid means one page.
 */
export function parseVideoShow(raw: unknown): number {
  const value = Array.isArray(raw) ? raw[0] : raw
  const n = Number.parseInt(String(value ?? ''), 10)
  if (!Number.isFinite(n) || n <= VIDEO_PAGE_SIZE) return VIDEO_PAGE_SIZE
  return Math.min(VIDEO_SHOW_MAX, Math.ceil(n / VIDEO_PAGE_SIZE) * VIDEO_PAGE_SIZE)
}

/** A filter choice needs at least this many videos behind it to be offered. */
export const VIDEO_FILTER_MIN = 3

/** Query parameters that change the /videos output. Also used for the ISR cache key. */
export const VIDEO_QUERY_KEYS = ['meal', 'dish', 'cuisine', 'sort', 'show'] as const

export interface VideoFilters {
  meal: MealType | null
  dish: Dish | null
  cuisine: Cuisine | null
}

function first(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value : null
}

/** Reads ?meal= (a meal slug, as in /recipes/desserts), ?dish= and ?cuisine=, ignoring anything invalid. */
export function parseVideoFilters(query: Record<string, unknown>): VideoFilters {
  return {
    meal: mealBySlug(first(query.meal) ?? '')?.value ?? null,
    dish: DISHES.find(d => d.value === first(query.dish))?.value ?? null,
    cuisine: CUISINES.find(c => c.value === first(query.cuisine) && c.value !== 'other')?.value ?? null,
  }
}

export interface VideoFacet { facet: string, value: string, videos: number }

/**
 * The choices for one filter, in taxonomy order: those with at least VIDEO_FILTER_MIN videos,
 * plus the current one whatever its count, so a selected filter never disappears.
 */
export function videoFilterChoices<V extends string>(
  facets: readonly VideoFacet[],
  facet: 'meal' | 'dish' | 'cuisine',
  values: readonly { value: V, label: string }[],
  current: V | null,
): { value: V, label: string, videos: number }[] {
  const counts = new Map(facets.filter(f => f.facet === facet).map(f => [f.value, f.videos]))
  return values
    .map(v => ({ value: v.value, label: v.label, videos: counts.get(v.value) ?? 0 }))
    .filter(v => v.videos >= VIDEO_FILTER_MIN || v.value === current)
}
