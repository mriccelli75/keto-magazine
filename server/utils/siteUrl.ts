import type { H3Event } from 'h3'
import { resolveSiteUrl } from '#shared/utils/site'

export function siteUrl(event: H3Event): string {
  const config = useRuntimeConfig(event)
  return resolveSiteUrl(config.public.siteUrl, config.public.vercelProductionHost, getRequestURL(event).origin)
}
