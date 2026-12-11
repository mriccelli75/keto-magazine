import type { AdminDb } from './admin'

/** End every current pinned cover. Returns how many were ended. */
export async function endPinnedCovers(db: AdminDb): Promise<number> {
  const now = new Date().toISOString()
  const { data, error } = await db.from('features').update({ ends_at: now })
    .eq('slot', 'cover').eq('pinned', true).lte('starts_at', now).or(`ends_at.is.null,ends_at.gt.${now}`)
    .select('id')
  if (error) dbFail('end pinned cover', error)
  return data.length
}
