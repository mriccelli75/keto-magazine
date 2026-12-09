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
