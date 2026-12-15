import type { Database, Tables } from '~~/types/database.types'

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

export const VIDEO_PAGE_SIZE = 12

/**
 * The /videos grid: the first page is fetched with the page (SSR), and `loadMore`
 * appends the next page in the browser. Changing the sort starts again from the top.
 */
export function useVideoFeed(sort: MaybeRefOrGetter<VideoSort>) {
  const client = useSupabaseClient<Database>()
  const more = ref<VideoCardData[]>([])
  const loading = ref(false)
  const loadFailed = ref(false)

  async function fetchPage(from: number) {
    const s = toValue(sort)
    const { data, error, count } = await client
      .from('videos')
      .select(VIDEO_FIELDS, { count: 'exact' })
      .order(s === 'new' ? 'published_at' : 'score', { ascending: false, nullsFirst: false })
      .order('id') // stable tiebreak so pages never overlap or skip
      .range(from, from + VIDEO_PAGE_SIZE - 1)
    if (error) {
      console.error('[videos]', error.message)
      throw createError({ statusCode: 500, statusMessage: 'Videos could not be loaded' })
    }
    return { videos: data satisfies VideoCardData[], total: count ?? 0 }
  }

  const first = useAsyncData(() => `videos:feed:${toValue(sort)}`, () => fetchPage(0), {
    watch: [() => toValue(sort)],
  })

  watch(() => toValue(sort), () => {
    more.value = []
    loadFailed.value = false
  })

  const videos = computed(() => [...(first.data.value?.videos ?? []), ...more.value])
  const total = computed(() => first.data.value?.total ?? 0)
  const hasMore = computed(() => videos.value.length < total.value)

  /** Appends the next page. Resolves to how many videos were added. */
  async function loadMore() {
    if (loading.value || !hasMore.value) return 0
    loading.value = true
    loadFailed.value = false
    try {
      const page = await fetchPage(videos.value.length)
      const seen = new Set(videos.value.map(v => v.id))
      const fresh = page.videos.filter(v => !seen.has(v.id))
      more.value = [...more.value, ...fresh]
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

  return { first, videos, total, hasMore, loading, loadFailed, loadMore }
}
