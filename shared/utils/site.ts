/**
 * The site's public address, used for canonical links, share previews, the sitemap and robots.txt.
 * Set NUXT_PUBLIC_SITE_URL once the domain is live. Until then, Vercel's production address is
 * used, then the address of the current request (local dev and previews).
 */
export function resolveSiteUrl(configured: string, vercelProductionHost: string | undefined, requestOrigin: string): string {
  const pick = configured || (vercelProductionHost ? `https://${vercelProductionHost}` : '') || requestOrigin
  return pick.replace(/\/+$/, '')
}
