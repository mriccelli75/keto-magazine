/**
 * Firecrawl v2 client for /map and /scrape.
 *
 * The free tier allows about 10 requests a minute, so calls are spaced at least `minGapMs` apart
 * and a rate-limited call is retried once after the wait Firecrawl asks for (capped at 30 s).
 */
import { sleep } from './runtime.ts'

const API = 'https://api.firecrawl.dev/v2'

interface FirecrawlResponse {
  success?: boolean
  error?: string
  links?: ({ url?: string } | string)[]
  data?: { rawHtml?: string, metadata?: { statusCode?: number } }
}

export function createFirecrawl(apiKey: string, minGapMs = 6500) {
  let lastCall = 0

  async function call(path: 'map' | 'scrape', body: Record<string, unknown>, retried = false): Promise<FirecrawlResponse> {
    const wait = lastCall + minGapMs - Date.now()
    if (wait > 0) await sleep(wait)
    lastCall = Date.now()

    const res = await fetch(`${API}/${path}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45_000),
    })

    if (res.status === 429 && !retried) {
      const after = Number(res.headers.get('retry-after'))
      await sleep(Math.min(Number.isFinite(after) && after > 0 ? after * 1000 : 20_000, 30_000))
      return call(path, body, true)
    }

    const payload = await res.json().catch(() => null) as FirecrawlResponse | null
    if (!res.ok || !payload?.success) {
      throw new Error(`Firecrawl ${path} failed (${res.status}): ${payload?.error ?? res.statusText}`)
    }
    return payload
  }

  return {
    /** URLs on a site, ranked by relevance to `search`. 1 credit. */
    async map(url: string, search: string, limit = 200): Promise<string[]> {
      const r = await call('map', { url, search, limit })
      return (r.links ?? [])
        .map(l => (typeof l === 'string' ? l : l.url))
        .filter((l): l is string => typeof l === 'string')
    },

    /** The page's raw HTML, which is where the JSON-LD lives. 1 credit. */
    async rawHtml(url: string): Promise<{ html: string, status: number | null }> {
      const r = await call('scrape', { url, formats: ['rawHtml'], onlyMainContent: false })
      return { html: r.data?.rawHtml ?? '', status: r.data?.metadata?.statusCode ?? null }
    },
  }
}
