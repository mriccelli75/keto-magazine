import type { Database, Tables } from '~~/types/database.types'
import type { VideoFacet, VideoFilters } from '~/utils/videos'

export type VideoCardData = Pick<
  Tables<'videos'>,
  'id' | 'youtube_id' | 'title' | 'thumbnail_url' | 'channel_title' | 'view_count' | 'published_at' | 'cuisine'
>

const VIDEO_FIELDS = 'id, youtube_id, title, thumbnail_url, channel_title, view_count, published_at, cuisine' as const

export type VideoSort = 'top' | 'new'

export function useVideos(options: { sort?: MaybeRefOrGetter<VideoSort>, limit?: number } = {}) {
  const client = useSupabaseClient<Database>()
  const limit = options.limit ?? 48

  return useAsyncData(
    () => `videos:${toValue(options.sort) ?? 'top'}:${limit}`,
    async () => {
      const sort = toValue(options.sort) ?? 'top'
      const { data, error } = await client
        .from('videos')
        .select(VIDEO_FIELDS)
        .order(sort === 'new' ? 'published_at' : 'score', { ascending: false, nullsFirst: false })
        .limit(limit)
      if (error) {
        console.error('[videos]', error.message)
        throw createError({ statusCode: 500, statusMessage: 'Videos could not be loaded' })
      }
      return data satisfies VideoCardData[]
    },
    { watch: [() => toValue(options.sort)] },
  )
}

/**
 * The /videos grid. Renders `show` videos on arrival (from ?show=, so coming back keeps the
 * reader's place), and `loadMore` appends the next page in the browser. Changing the sort or
 * a filter starts again from the top.
 */
export function useVideoFeed(sort: MaybeRefOrGetter<VideoSort>, filters: MaybeRefOrGetter<VideoFilters>, show: MaybeRefOrGetter<number>) {
  const client = useSupabaseClient<Database>()
  const loading = ref(false)
  const loadFailed = ref(false)

  async function fetchRange(from: number, count: number) {
    const s = toValue(sort)
    const f = toValue(filters)
    let query = client.from('videos').select(VIDEO_FIELDS, { count: 'exact' })
    if (f.meal) query = query.contains('meal_types', [f.meal])
    if (f.dish) query = query.contains('dishes', [f.dish])
    if (f.cuisine) query = query.eq('cuisine', f.cuisine)
    const { data, error, count: total } = await query
      .order(s === 'new' ? 'published_at' : 'score', { ascending: false, nullsFirst: false })
      .order('id') // stable tiebreak so pages never overlap or skip
      .range(from, from + count - 1)
    if (error) {
      console.error('[videos]', error.message)
      throw createError({ statusCode: 500, statusMessage: 'Videos could not be loaded' })
    }
    return { videos: data satisfies VideoCardData[], total: total ?? 0 }
  }

  // Keyed on the sort and filters only: `show` is read when the page arrives, and the URL then
  // follows loadMore without refetching what is already on screen.
  const key = () => {
    const f = toValue(filters)
    return `videos:feed:${toValue(sort)}:${f.meal ?? ''}:${f.dish ?? ''}:${f.cuisine ?? ''}`
  }
  const feed = useAsyncData(key, () => fetchRange(0, toValue(show)))

  watch(key, () => {
    loadFailed.value = false
  })

  const videos = computed(() => feed.data.value?.videos ?? [])
  const total = computed(() => feed.data.value?.total ?? 0)
  const hasMore = computed(() => videos.value.length < total.value)

  /** Appends the next page. Resolves to how many videos were added. */
  async function loadMore() {
    const current = feed.data.value
    if (loading.value || !current || !hasMore.value) return 0
    loading.value = true
    loadFailed.value = false
    try {
      const page = await fetchRange(current.videos.length, VIDEO_PAGE_SIZE)
      const seen = new Set(current.videos.map(v => v.id))
      const fresh = page.videos.filter(v => !seen.has(v.id))
      feed.data.value = { videos: [...current.videos, ...fresh], total: page.total }
      return fresh.length
    }
    catch {
      loadFailed.value = true
      return 0
    }
    finally {
      loading.value = false
    }
  }

  return { feed, videos, total, hasMore, loading, loadFailed, loadMore }
}

/** How many visible videos each meal, dish and cuisine has, for the /videos filters. */
export function useVideoFacets() {
  const client = useSupabaseClient<Database>()
  return useAsyncData('videos:facets', async () => {
    const { data, error } = await client.rpc('video_facets')
    // The filters are a nicety: without counts the page still lists every video.
    if (error) {
      console.error('[videos:facets]', error.message)
      return [] as VideoFacet[]
    }
    return data satisfies VideoFacet[]
  })
}
