import type { Database, Tables } from '~~/types/database.types'

export type ArticleListItem = Pick<Tables<'articles'>, 'id' | 'slug' | 'title' | 'dek' | 'hero_image' | 'tags' | 'published_at'>

const LIST_FIELDS = 'id, slug, title, dek, hero_image, tags, published_at' as const

function fail(error: { message: string }): never {
  console.error('[articles]', error.message)
  throw createError({ statusCode: 500, statusMessage: 'Articles could not be loaded' })
}

/** Published articles, newest first. RLS hides drafts. */
export function useArticles(limit = 30) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(`articles:${limit}`, async () => {
    const { data, error } = await client
      .from('articles')
      .select(LIST_FIELDS)
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(limit)
    if (error) fail(error)
    return data satisfies ArticleListItem[]
  })
}

export function useArticle(slug: MaybeRefOrGetter<string>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(() => `article:${toValue(slug)}`, async () => {
    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('slug', toValue(slug))
      .maybeSingle()
    if (error) fail(error)
    return data
  })
}
