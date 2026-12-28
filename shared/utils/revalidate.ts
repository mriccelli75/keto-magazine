/** An article's public state before or after an admin change. null: it didn't exist. */
export interface ArticleState {
  slug: string
  status: string
}

/**
 * The cached public pages an article change affects: its own page (old and new address when the
 * slug changes), the articles list and the home page, each with its data file. Empty when the article was a draft before
 * and after, since drafts appear nowhere public.
 */
export function articlePagesToRefresh(before: ArticleState | null, after: ArticleState | null): string[] {
  const live = [before, after].filter((a): a is ArticleState => a?.status === 'published')
  if (!live.length) return []
  const own = [before, after].filter((a): a is ArticleState => a !== null).map(a => `/articles/${encodeURIComponent(a.slug)}`)
  const pages = [...new Set([...own, '/articles', '/'])]
  return pages.flatMap(page => [page, payloadPath(page)])
}

/** Nuxt caches each page's data separately, for in-site navigation: /articles/x/_payload.json. */
function payloadPath(page: string): string {
  return `${page.replace(/\/$/, '')}/_payload.json`
}
