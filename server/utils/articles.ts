import type { H3Event } from 'h3'
import { checkArticle } from '#shared/utils/admin'
import type { AdminDb } from './admin'

export const ARTICLE_ADMIN_FIELDS = 'id, slug, title, dek, body_md, hero_image, tags, status, published_at' as const

/** Read and validate the editor's JSON body. 422 with a message per field when it's wrong. */
export async function readArticle(event: H3Event) {
  const body = await readBody(event).catch(() => null)
  const checked = checkArticle(body, supabaseUrl(event))
  if (!checked.ok) {
    throw createError({ statusCode: 422, statusMessage: 'Check the highlighted fields', data: { errors: checked.errors } })
  }
  return checked.value
}

/** 409 if another article already uses this slug. */
export async function assertSlugFree(db: AdminDb, slug: string, exceptId?: string) {
  let q = db.from('articles').select('id').eq('slug', slug).limit(1)
  if (exceptId) q = q.neq('id', exceptId)
  const { data, error } = await q
  if (error) dbFail('slug check', error)
  if (data.length) {
    throw createError({ statusCode: 409, statusMessage: 'That web address is taken', data: { errors: { slug: 'Another article already uses this web address.' } } })
  }
}
