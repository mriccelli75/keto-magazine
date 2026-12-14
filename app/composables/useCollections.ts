import type { Database, Tables } from '~~/types/database.types'
import { CARD_FIELDS, type RecipeCardData } from '~/composables/useRecipes'

export type CollectionSummary = Pick<Tables<'collections'>, 'id' | 'slug' | 'title' | 'dek' | 'ranked' | 'published_at'> & {
  /** The first few recipes, for the photo and the home-page preview. */
  recipes: RecipeCardData[]
  /** Every recipe in the list, hidden ones included; close enough for "8 recipes". */
  count: number
}

/** A recipe in a collection: the card data, the source link, and our note on it. */
export type CollectionEntry = {
  note: string | null
  recipe: RecipeCardData & Pick<Tables<'recipes'>, 'url' | 'author'>
}

export type CollectionDetail = Pick<Tables<'collections'>, 'id' | 'slug' | 'title' | 'dek' | 'intro_md' | 'ranked' | 'published_at' | 'updated_at'> & {
  entries: CollectionEntry[]
}

const SUMMARY_FIELDS = `id, slug, title, dek, ranked, published_at, count:collection_items(count), items:collection_items(position, recipe:recipes(${CARD_FIELDS}))` as const

function fail(error: { message: string }): never {
  console.error('[collections]', error.message)
  throw createError({ statusCode: 500, statusMessage: 'Collections could not be loaded' })
}

/**
 * The embedded recipe is null when RLS hides it (a recipe taken off the site), so those drop out
 * here rather than leaving a gap in the list.
 */
function present<T extends { recipe: unknown }>(items: T[]): (T & { recipe: NonNullable<T['recipe']> })[] {
  return items.filter((i): i is T & { recipe: NonNullable<T['recipe']> } => i.recipe !== null)
}

/** Published collections, newest first, each with its first few recipes. RLS hides drafts. */
export function useCollectionList(options: { limit?: number, preview?: number, key?: string } = {}) {
  const client = useSupabaseClient<Database>()
  const limit = options.limit ?? 30
  const preview = options.preview ?? 1

  return useAsyncData(options.key ?? `collections:${limit}:${preview}`, async () => {
    const { data, error } = await client
      .from('collections')
      .select(SUMMARY_FIELDS)
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('position', { referencedTable: 'items' })
      // Ask for a few spare, in case some of the first recipes are hidden.
      .limit(preview + 4, { referencedTable: 'items' })
      .limit(limit)
    if (error) fail(error)
    return data.map(({ items, count, ...c }): CollectionSummary => ({
      ...c,
      count: count[0]?.count ?? 0,
      recipes: present(items).slice(0, preview).map(i => i.recipe satisfies RecipeCardData),
    }))
  })
}

export function useCollection(slug: MaybeRefOrGetter<string>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(() => `collection:${toValue(slug)}`, async () => {
    const { data, error } = await client
      .from('collections')
      .select(`id, slug, title, dek, intro_md, ranked, published_at, updated_at, items:collection_items(position, note, recipe:recipes(${CARD_FIELDS}, url, author))`)
      .eq('slug', toValue(slug))
      .order('position', { referencedTable: 'items' })
      .maybeSingle()
    if (error) fail(error)
    if (!data) return null
    const { items, ...c } = data
    return { ...c, entries: present(items).map(i => ({ note: i.note, recipe: i.recipe })) } satisfies CollectionDetail
  })
}
