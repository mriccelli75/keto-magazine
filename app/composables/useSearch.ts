import type { Database } from '~~/types/database.types'
import type { RecipeCardData } from '~/composables/useRecipes'
import type { ArticleListItem } from '~/composables/useArticles'
import type { VideoCardData } from '~/composables/useVideos'
import { cleanSearchQuery } from '#shared/utils/search'

/** How many of each kind the results page shows. */
export const SEARCH_LIMITS = { recipes: 24, articles: 6, videos: 6 } as const

export interface SiteSearchResults {
  recipes: RecipeCardData[]
  articles: ArticleListItem[]
  videos: VideoCardData[]
}

const EMPTY: SiteSearchResults = { recipes: [], articles: [], videos: [] }

/**
 * Recipes, articles and videos matching a search, best match first.
 * Runs Postgres full-text search through the search_* functions, which respect RLS,
 * so hidden recipes and videos and draft articles never come back.
 */
export function useSiteSearch(q: MaybeRefOrGetter<string>) {
  const client = useSupabaseClient<Database>()

  return useAsyncData(
    () => `search:${cleanSearchQuery(toValue(q))}`,
    async (): Promise<SiteSearchResults> => {
      const query = cleanSearchQuery(toValue(q))
      if (!query) return EMPTY

      const [recipes, articles, videos] = await Promise.all([
        client.rpc('search_recipes', { q: query, max_results: SEARCH_LIMITS.recipes }),
        client.rpc('search_articles', { q: query, max_results: SEARCH_LIMITS.articles }),
        client.rpc('search_videos', { q: query, max_results: SEARCH_LIMITS.videos }),
      ])
      const error = recipes.error ?? articles.error ?? videos.error
      if (error) {
        console.error('[search]', error.message)
        throw createError({ statusCode: 500, statusMessage: 'Search isn’t working right now' })
      }

      return {
        // The recipe card expects the source as a joined object.
        recipes: (recipes.data ?? []).map(({ source_name, ...r }) => ({
          ...r,
          source: source_name ? { name: source_name } : null,
        })) satisfies RecipeCardData[],
        articles: (articles.data ?? []) satisfies ArticleListItem[],
        videos: (videos.data ?? []) satisfies VideoCardData[],
      }
    },
    { watch: [() => cleanSearchQuery(toValue(q))] },
  )
}
