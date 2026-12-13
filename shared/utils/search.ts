/** Longest search we accept. The database trims to the same length. */
export const SEARCH_MAX_LENGTH = 80

// Control characters (C0, DEL and C1), which can't be typed into a search box.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g

/**
 * Tidy what a reader typed, for the search box, the page title and the database.
 * Takes the raw `?q=` value, which Vue Router gives as a string, an array or nothing.
 * Returns '' when there is nothing to search for.
 */
export function cleanSearchQuery(raw: unknown): string {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string') return ''
  return value.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX_LENGTH).trim()
}
