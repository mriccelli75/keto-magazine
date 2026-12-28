import type { H3Event } from 'h3'

/**
 * Rebuild cached (ISR) pages now instead of waiting for them to expire. Vercel regenerates a page
 * when a request carries `x-prerender-revalidate` with the deployment's bypass token (set in
 * nuxt.config.ts). Pages are refreshed on the address the admin is using, so production
 * refreshes production. Never throws: a failed refresh is logged, and the page still updates
 * within the hour.
 */
export async function revalidatePages(event: H3Event, paths: string[]): Promise<void> {
  // ISR only exists on Vercel. Locally every page renders fresh anyway.
  if (!paths.length || !process.env.VERCEL) return
  const token = useRuntimeConfig(event).isrBypassToken
  if (!token) return
  const origin = getRequestURL(event).origin

  await Promise.all(paths.map(async (path) => {
    try {
      const res = await fetch(origin + path, {
        method: 'HEAD',
        headers: { 'x-prerender-revalidate': token },
        signal: AbortSignal.timeout(15_000),
      })
      // A 404 is fine: it's the refreshed answer for an article that was unpublished or deleted.
      if (!res.ok && res.status !== 404) console.warn(`[revalidate] ${path}: HTTP ${res.status}`)
    }
    catch (err) {
      console.warn(`[revalidate] ${path}:`, err instanceof Error ? err.message : err)
    }
  }))
}
