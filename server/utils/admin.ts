import type { H3Event } from 'h3'
import { serverSupabaseServiceRole, serverSupabaseUser } from '#supabase/server'
import type { Database } from '~~/types/database.types'
import { isUuid } from '#shared/utils/admin'

export type AdminDb = ReturnType<typeof serverSupabaseServiceRole<Database>>

/**
 * Every /api/admin route starts here. Returns a service-role client only for a signed-in user
 * listed in `admins`. 401 when signed out, 403 when signed in but not an admin.
 *
 * Writes must be JSON (or multipart for uploads): an HTML form on another site can't send
 * those content types without a CORS preflight, which these routes never answer. The auth cookie
 * is also SameSite=Lax, so a cross-site POST arrives signed out.
 */
export async function requireAdmin(event: H3Event, opts: { body?: 'json' | 'multipart' } = {}): Promise<{ db: AdminDb, userId: string, email: string | null }> {
  setHeader(event, 'Cache-Control', 'private, no-store')

  const method = event.method
  if (method !== 'GET' && method !== 'HEAD' && method !== 'DELETE') {
    const type = getHeader(event, 'content-type') ?? ''
    const want = opts.body ?? 'json'
    const ok = want === 'json' ? /^application\/json\b/i.test(type) : /^multipart\/form-data\b/i.test(type)
    if (!ok) throw createError({ statusCode: 415, statusMessage: 'Unsupported content type' })
  }

  const user = await serverSupabaseUser(event).catch(() => null)
  const userId = typeof user?.sub === 'string' ? user.sub : null
  if (!userId) throw createError({ statusCode: 401, statusMessage: 'Sign in to continue' })

  const db = serverSupabaseServiceRole<Database>(event)
  const { data, error } = await db.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) {
    console.error('[admin] admin check failed', error.message)
    throw createError({ statusCode: 500, statusMessage: 'Could not check your access' })
  }
  if (!data) throw createError({ statusCode: 403, statusMessage: 'This account is not an admin' })

  return { db, userId, email: typeof user?.email === 'string' ? user.email : null }
}

/** Turn a database error into a plain 500 without leaking details. */
export function dbFail(where: string, error: { message: string, code?: string }): never {
  if (error.code === '23505') {
    throw createError({ statusCode: 409, statusMessage: 'That web address is taken', data: { errors: { slug: 'Another article already uses this web address.' } } })
  }
  console.error(`[admin] ${where}`, error.code ?? '', error.message)
  throw createError({ statusCode: 500, statusMessage: 'The change could not be saved' })
}

/** The uuid in the route, or 400. */
export function routeId(event: H3Event): string {
  const id = getRouterParam(event, 'id')
  if (!isUuid(id)) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })
  return id
}

export function supabaseUrl(event: H3Event): string {
  return useRuntimeConfig(event).public.supabase.url
}
