/**
 * YouTube Data API v3 (PLAN.md §6.2). Never scrape YouTube itself.
 *
 * Quota per call: playlistItems 1, videos 1 (per 50 ids), search 100. The daily allowance is 10,000.
 */
import { parseIsoDuration } from './jsonld.ts'

const API = 'https://www.googleapis.com/youtube/v3'

export interface VideoInfo {
  youtubeId: string
  title: string
  channelId: string
  channelTitle: string
  thumbnailUrl: string | null
  publishedAt: string | null
  durationMin: number | null
  viewCount: number | null
  likeCount: number | null
  madeForKids: boolean
}

interface Thumb { url?: string }
interface VideoItem {
  id: string
  snippet?: {
    title?: string
    channelId?: string
    channelTitle?: string
    publishedAt?: string
    liveBroadcastContent?: string
    thumbnails?: Record<string, Thumb>
  }
  statistics?: { viewCount?: string, likeCount?: string }
  contentDetails?: { duration?: string }
  status?: { madeForKids?: boolean }
}

/** Uploads playlist id: a channel's "UC..." id with "UU" in place of "UC". */
export function uploadsPlaylist(channelId: string): string {
  return channelId.startsWith('UC') ? `UU${channelId.slice(2)}` : channelId
}

/** "PT12M30S" -> 12.5 minutes (fractional, unlike recipe times). */
function durationMinutes(iso: string | undefined): number | null {
  if (!iso) return null
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  if (!m) return parseIsoDuration(iso)
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) + Number(m[3] ?? 0) / 60
}

const num = (s: string | undefined) => (s === undefined ? null : Number(s))

export function createYouTube(apiKey: string) {
  async function get<T>(path: string, params: Record<string, string>): Promise<T> {
    // The key goes in a header, not the query string: network errors quote the URL, and those
    // messages are saved to scrape_runs.
    const qs = new URLSearchParams(params)
    const res = await fetch(`${API}/${path}?${qs}`, {
      headers: { 'X-Goog-Api-Key': apiKey },
      signal: AbortSignal.timeout(20_000),
    })
    const body = await res.json().catch(() => null) as { error?: { message?: string } } | null
    if (!res.ok) throw new Error(`YouTube ${path} failed (${res.status}): ${body?.error?.message ?? res.statusText}`)
    return body as T
  }

  return {
    /** The most recent uploads on a channel. 1 unit. */
    async latestUploads(channelId: string, max = 25): Promise<string[]> {
      const r = await get<{ items?: { contentDetails?: { videoId?: string } }[] }>('playlistItems', {
        part: 'contentDetails', playlistId: uploadsPlaylist(channelId), maxResults: String(max),
      })
      return (r.items ?? []).map(i => i.contentDetails?.videoId).filter((v): v is string => !!v)
    },

    /**
     * Videos for a query published since `after`. 100 units. 'relevance' (YouTube's default)
     * surfaces good matches; 'viewCount' mostly returns clickbait and off-topic hits for broad terms.
     */
    async search(q: string, after: Date, opts: { max?: number, order?: 'relevance' | 'viewCount' } = {}): Promise<string[]> {
      const r = await get<{ items?: { id?: { videoId?: string } }[] }>('search', {
        part: 'id', type: 'video', q, order: opts.order ?? 'relevance', maxResults: String(opts.max ?? 25),
        publishedAfter: after.toISOString(), relevanceLanguage: 'en', videoDuration: 'medium',
        safeSearch: 'strict', videoEmbeddable: 'true',
      })
      return (r.items ?? []).map(i => i.id?.videoId).filter((v): v is string => !!v)
    },

    /** Details and statistics, 50 ids per call at 1 unit each. */
    async details(ids: string[]): Promise<VideoInfo[]> {
      const out: VideoInfo[] = []
      for (let i = 0; i < ids.length; i += 50) {
        const r = await get<{ items?: VideoItem[] }>('videos', {
          part: 'snippet,statistics,contentDetails,status', id: ids.slice(i, i + 50).join(','),
        })
        for (const v of r.items ?? []) {
          const s = v.snippet ?? {}
          if (s.liveBroadcastContent && s.liveBroadcastContent !== 'none') continue
          const t = s.thumbnails ?? {}
          out.push({
            youtubeId: v.id,
            title: s.title ?? '',
            channelId: s.channelId ?? '',
            channelTitle: s.channelTitle ?? '',
            thumbnailUrl: (t.maxres ?? t.standard ?? t.high ?? t.medium ?? t.default)?.url ?? null,
            publishedAt: s.publishedAt ?? null,
            durationMin: durationMinutes(v.contentDetails?.duration),
            viewCount: num(v.statistics?.viewCount),
            likeCount: num(v.statistics?.likeCount),
            madeForKids: v.status?.madeForKids ?? false,
          })
        }
      }
      return out
    },
  }
}
