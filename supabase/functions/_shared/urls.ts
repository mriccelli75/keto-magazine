/** URL helpers for recipe discovery: normalising, filtering out non-recipe pages, and slugs. */

/** Lower-case host, no query, no hash, no trailing slash. Recipes are upserted on this form. */
export function normalizeUrl(raw: string): string | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const path = u.pathname.replace(/\/+$/, '')
  return `https://${u.host.toLowerCase()}${path}`
}

const bareHost = (host: string) => host.toLowerCase().replace(/^www\./, '')

const NOT_RECIPE = /(?:^|-)(?:category|tag|tags|page|author|about|contact|privacy|terms|disclosure|shop|store|cookbooks?|guide|guides|what-is|vs|list|meal-plans?|faq|recipe-index|recipes|ideas|roundup|collection|subscribe|newsletter|login|account|cart|search|calculator|diet|ketosis|beginners?|benefits|review|reviews)(?:-|$)/

/**
 * A cheap guess at whether a URL is a single recipe, made before we spend a Firecrawl credit on it.
 * Pages that pass but turn out not to be recipes are remembered in scraped_urls.
 */
export function looksLikeRecipeUrl(url: string, baseUrl: string): boolean {
  let u: URL, base: URL
  try {
    u = new URL(url)
    base = new URL(baseUrl)
  } catch {
    return false
  }
  if (bareHost(u.host) !== bareHost(base.host)) return false

  const segments = u.pathname.split('/').filter(Boolean)
  const slug = segments.at(-1) ?? ''
  const okDepth = segments.length === 1 || (segments.length === 2 && /^recipes?$/.test(segments[0]!))
  if (!okDepth) return false
  if (/\.[a-z0-9]{2,4}$/i.test(slug)) return false // files: .pdf, .jpg, .xml
  if (/^\d/.test(slug)) return false // "30-easy-keto-dinners" roundups
  if (NOT_RECIPE.test(slug)) return false
  return slug.length >= 4
}

export function slugify(title: string): string {
  const base = title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (base.length <= 80) return base || 'recipe'
  return base.slice(0, 80).replace(/-[^-]*$/, '')
}

/** The first of slug, slug-2, slug-3, ... not in `taken`. */
export function uniqueSlug(slug: string, taken: Set<string>): string {
  if (!taken.has(slug)) return slug
  for (let i = 2; ; i++) {
    const candidate = `${slug}-${i}`
    if (!taken.has(candidate)) return candidate
  }
}
