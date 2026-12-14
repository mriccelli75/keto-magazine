import type { Tables } from '~~/types/database.types'
import { CUISINES, MEALS } from '~~/app/utils/taxonomy'

/**
 * Every public page. Reads PostgREST with the anon key and no user session, so RLS keeps hidden
 * recipes and draft articles out even when the request comes from a signed-in admin.
 */
const STATIC_PATHS = ['/', '/recipes', '/takeout', '/videos', '/articles', '/calculator', '/collections', '/about']

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function day(iso: string | null): string | null {
  return iso ? iso.slice(0, 10) : null
}

/** The public slugs, cached for an hour (the scrapers add content once a day). */
const publicSlugs = defineCachedFunction(async () => {
  const { url, key } = useRuntimeConfig().public.supabase
  const rest = (path: string) => $fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    timeout: 10_000,
  })
  try {
    const [recipes, articles, collections] = await Promise.all([
      rest('recipes?select=slug,last_seen_at&order=score.desc.nullslast&limit=5000') as Promise<Pick<Tables<'recipes'>, 'slug' | 'last_seen_at'>[]>,
      rest('articles?select=slug,published_at&order=published_at.desc&limit=5000') as Promise<Pick<Tables<'articles'>, 'slug' | 'published_at'>[]>,
      rest('collections?select=slug,updated_at&order=published_at.desc&limit=5000') as Promise<Pick<Tables<'collections'>, 'slug' | 'updated_at'>[]>,
    ])
    return { recipes, articles, collections }
  }
  catch (err) {
    console.error('[sitemap] query failed', (err as { statusCode?: number }).statusCode ?? '')
    throw createError({ statusCode: 503, statusMessage: 'Sitemap unavailable' })
  }
}, { maxAge: 3600, name: 'sitemap-slugs', getKey: () => 'all' })

export default defineEventHandler(async (event) => {
  const origin = siteUrl(event)
  const { recipes, articles, collections } = await publicSlugs()

  const entries: { path: string, lastmod: string | null }[] = [
    ...STATIC_PATHS.map(path => ({ path, lastmod: null })),
    ...MEALS.map(m => ({ path: `/recipes/${m.slug}`, lastmod: null })),
    ...CUISINES.map(c => ({ path: `/cuisine/${c.value}`, lastmod: null })),
    ...recipes.map(r => ({ path: `/recipes/r/${encodeURIComponent(r.slug)}`, lastmod: day(r.last_seen_at) })),
    ...articles.map(a => ({ path: `/articles/${encodeURIComponent(a.slug)}`, lastmod: day(a.published_at) })),
    ...collections.map(c => ({ path: `/collections/${encodeURIComponent(c.slug)}`, lastmod: day(c.updated_at) })),
  ]

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=3600')
  const urls = entries.map(e =>
    `  <url><loc>${escapeXml(origin + e.path)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
})
