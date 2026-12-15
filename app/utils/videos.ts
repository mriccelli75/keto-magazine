/** Videos added per "Load more videos" press on /videos. */
export const VIDEO_PAGE_SIZE = 12

/** Largest ?show= honoured, so a hand-edited URL can't ask for an unbounded query. */
export const VIDEO_SHOW_MAX = 480

/**
 * Reads ?show= on /videos: how many videos to render on arrival. Rounds up to a whole
 * number of pages, so every count maps to one cached page; anything invalid means one page.
 */
export function parseVideoShow(raw: unknown): number {
  const value = Array.isArray(raw) ? raw[0] : raw
  const n = Number.parseInt(String(value ?? ''), 10)
  if (!Number.isFinite(n) || n <= VIDEO_PAGE_SIZE) return VIDEO_PAGE_SIZE
  return Math.min(VIDEO_SHOW_MAX, Math.ceil(n / VIDEO_PAGE_SIZE) * VIDEO_PAGE_SIZE)
}
