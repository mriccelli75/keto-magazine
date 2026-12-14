import type { H3Event } from 'h3'
import { checkCollection, type CollectionInput } from '#shared/utils/admin'
import type { AdminDb } from './admin'

export const COLLECTION_ADMIN_FIELDS = 'id, slug, title, dek, intro_md, ranked, status, published_at, updated_at' as const

/** The recipe fields the editor shows for each item; hidden ones included, so they can be spotted. */
const ITEM_FIELDS = 'position, note, recipe:recipes(id, slug, title, image_url, net_carbs_g, hidden, source:sources(name))' as const

/** Read and validate the editor's JSON body. 422 with a message per field when it's wrong. */
export async function readCollection(event: H3Event): Promise<CollectionInput> {
  const body = await readBody(event).catch(() => null)
  const checked = checkCollection(body)
  if (!checked.ok) {
    throw createError({ statusCode: 422, statusMessage: 'Check the highlighted fields', data: { errors: checked.errors } })
  }
  return checked.value
}

/** 409 if another collection already uses this slug. */
export async function assertCollectionSlugFree(db: AdminDb, slug: string, exceptId?: string) {
  let q = db.from('collections').select('id').eq('slug', slug).limit(1)
  if (exceptId) q = q.neq('id', exceptId)
  const { data, error } = await q
  if (error) dbFail('collection slug check', error)
  if (data.length) {
    throw createError({ statusCode: 409, statusMessage: 'That web address is taken', data: { errors: { slug: 'Another collection already uses this web address.' } } })
  }
}

/** 422 if any recipe in the list doesn't exist (deleted since it was added). */
export async function assertRecipesExist(db: AdminDb, ids: string[]) {
  if (!ids.length) return
  const { data, error } = await db.from('recipes').select('id').in('id', ids)
  if (error) dbFail('check collection recipes', error)
  if (data.length !== ids.length) {
    throw createError({ statusCode: 422, statusMessage: 'Check the highlighted fields', data: { errors: { items: 'One of the recipes no longer exists. Remove it and save again.' } } })
  }
}

/** Replace the collection's recipes, in order, in one transaction. */
export async function saveItems(db: AdminDb, collectionId: string, items: CollectionInput['items']) {
  // Spread into plain objects: the generated Json type doesn't accept the interface directly.
  const p_items = items.map(i => ({ recipe_id: i.recipe_id, note: i.note }))
  const { error } = await db.rpc('save_collection_items', { p_collection_id: collectionId, p_items })
  if (error) dbFail('save collection recipes', error)
}

/** A collection with its recipes in order, for the editor. 404 when missing. */
export async function readCollectionForEditor(db: AdminDb, id: string) {
  const { data, error } = await db.from('collections')
    .select(`${COLLECTION_ADMIN_FIELDS}, items:collection_items(${ITEM_FIELDS})`)
    .eq('id', id)
    .order('position', { referencedTable: 'collection_items' })
    .maybeSingle()
  if (error) dbFail('read collection', error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Collection not found' })
  const { items, ...collection } = data
  return {
    ...collection,
    items: items.flatMap(i => (i.recipe ? [{ note: i.note, recipe: i.recipe }] : [])),
  }
}
