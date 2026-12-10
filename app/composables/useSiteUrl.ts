import { resolveSiteUrl } from '#shared/utils/site'

/** The site's public origin, with no trailing slash. */
export function useSiteUrl(): string {
  const config = useRuntimeConfig()
  return resolveSiteUrl(config.public.siteUrl, config.public.vercelProductionHost, useRequestURL().origin)
}
