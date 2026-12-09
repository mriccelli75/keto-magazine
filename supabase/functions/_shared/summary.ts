/**
 * A short summary for a scraped recipe, written by us from its metadata only.
 *
 * The source's own description is never read or reused (CLAUDE.md content rules), so the summary
 * can't copy their writing. It's deliberately plain; the admin (phase 7) can rewrite it.
 */
import type { Cuisine, MealType } from './classify.ts'

const CUISINE_WORD: Record<Cuisine, string> = {
  chinese: 'Chinese-style',
  italian: 'Italian-style',
  mexican: 'Mexican-style',
  american: '', // most sites tag everything American by default, so it says nothing
  mediterranean: 'Mediterranean',
  asian: 'Asian-inspired',
  other: '',
}

function mealPhrase(meals: MealType[]): string {
  const has = (m: MealType) => meals.includes(m)
  if (has('breakfast')) return 'breakfast'
  if (has('dessert')) return 'dessert'
  if (has('lunch') && has('dinner')) return 'lunch or dinner'
  if (has('snack')) return 'snack'
  if (has('lunch')) return 'lunch'
  return 'dinner'
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const hours = h === 1 ? '1 hour' : `${h} hours`
  if (h === 0) return `${m} minutes`
  return m === 0 ? hours : `${hours} ${m} minutes`
}

export interface SummaryInput {
  meals: MealType[]
  cuisine: Cuisine
  totalTimeMin: number | null
  rating: number | null
  reviewCount: number
  sourceName: string
}

export function summarize(r: SummaryInput): string {
  const subject = [CUISINE_WORD[r.cuisine], 'keto', mealPhrase(r.meals)].filter(Boolean).join(' ')
  const article = /^[aeiou]/i.test(subject) ? 'An' : 'A'
  const time = r.totalTimeMin ? `, ready in ${formatDuration(r.totalTimeMin)}` : ''
  const first = `${article} ${subject}${time}.`

  const second = r.rating !== null && r.reviewCount >= 5
    ? `Rated ${r.rating.toFixed(1)} out of 5 from ${r.reviewCount.toLocaleString('en-US')} reviews at ${r.sourceName}.`
    : `From ${r.sourceName}.`

  return `${first} ${second}`
}
