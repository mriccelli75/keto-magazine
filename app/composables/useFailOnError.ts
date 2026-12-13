import type { Ref } from 'vue'

type LoadError = { statusCode?: number, statusMessage?: string }
type ErrorRef = Ref<LoadError | null | undefined>

function toPageError(e: LoadError) {
  return createError({
    statusCode: e.statusCode ?? 500,
    statusMessage: e.statusMessage || 'This page could not be loaded',
    fatal: true,
  })
}

/**
 * Show the error page (app/error.vue) when a page's main data fails to load, rather than
 * rendering the header and footer around an empty page. Pass the `error` refs from the page's
 * useAsyncData calls.
 *
 * On the server this sends a 500, so the CDN doesn't keep the broken page for the ISR window.
 * In the browser it also catches later refetches, such as a filter change, that fail.
 */
export function useFailOnError(...errors: ErrorRef[]) {
  const firstError = () => errors.map(e => e.value).find(Boolean) ?? null

  const now = firstError()
  if (now) throw toPageError(now)

  watch(firstError, (e) => {
    if (e) showError(toPageError(e))
  })
}
