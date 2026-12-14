/**
 * Saved recipes: a reader's list, kept in their browser (no account), and the ?r= share link.
 * Recipes are saved by id (a UUID), which stays the same even if a recipe's title or slug changes.
 */

export const SAVED_STORAGE_KEY = 'keto-mag:saved:v1'

/** Most recipes one list holds; also keeps a share link a sensible length. */
export const SAVED_LIMIT = 100

export interface SavedItem {
  id: string
  /** When it was saved, in ms since the epoch. The list shows newest first. */
  at: number
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function isRecipeId(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/** Read the stored list. Anything malformed is dropped rather than trusted. Newest first. */
export function parseSaved(raw: string | null): SavedItem[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  }
  catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  const items: SavedItem[] = []
  for (const entry of data) {
    if (typeof entry !== 'object' || entry === null) continue
    const { id, at } = entry as Record<string, unknown>
    if (!isRecipeId(id) || seen.has(id)) continue
    seen.add(id)
    items.push({ id, at: typeof at === 'number' && Number.isFinite(at) ? at : 0 })
  }
  return items.sort((a, b) => b.at - a.at).slice(0, SAVED_LIMIT)
}

export function serializeSaved(items: SavedItem[]): string {
  return JSON.stringify(items.map(({ id, at }) => ({ id, at })))
}

/** Add a recipe to the top of the list. Already saved: unchanged. Full: the oldest drops off. */
export function addSaved(items: SavedItem[], id: string, at: number): SavedItem[] {
  if (!isRecipeId(id) || items.some(i => i.id === id)) return items
  return [{ id, at }, ...items].slice(0, SAVED_LIMIT)
}

export function removeSaved(items: SavedItem[], id: string): SavedItem[] {
  return items.filter(i => i.id !== id)
}

/**
 * Add a shared list to the reader's own. Shared recipes they don't have yet go on top, in the
 * shared order; recipes they already saved keep their place.
 */
export function mergeSaved(items: SavedItem[], ids: string[], at: number): SavedItem[] {
  const have = new Set(items.map(i => i.id))
  const added = ids.filter(id => isRecipeId(id) && !have.has(id))
  // Later shared recipes get earlier times, so the first shared recipe ends up on top.
  return [...added.map((id, n) => ({ id, at: at - n })), ...items].slice(0, SAVED_LIMIT)
}

/** The ?r= value for a share link: ids joined by commas. */
export function encodeShare(ids: string[]): string {
  return ids.slice(0, SAVED_LIMIT).join(',')
}

/** Read a ?r= value. Invalid ids and repeats are dropped; returns [] for anything else. */
export function decodeShare(value: unknown): string[] {
  if (typeof value !== 'string') return []
  return [...new Set(value.split(',').map(s => s.trim().toLowerCase()).filter(isRecipeId))].slice(0, SAVED_LIMIT)
}
