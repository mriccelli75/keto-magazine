/**
 * Shared Edge Function plumbing: the cron-secret check, the service-role client, and logging
 * each job to scrape_runs.
 *
 * Server-side only. The service-role key comes from the Edge Function environment and never
 * leaves it.
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import type { Database, Json } from './database.types.ts'

export type Admin = SupabaseClient<Database>

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function digest(s: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
}

/** Compares SHA-256 digests in constant time, so the check doesn't leak the secret's length or prefix. */
async function sameSecret(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)])
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!
  return diff === 0
}

/**
 * The scrapers are called by pg_cron (and by hand while testing) with
 * "Authorization: Bearer <CRON_SECRET>". Returns an error response, or null when the call may go ahead.
 */
export async function rejectUnlessCron(req: Request): Promise<Response | null> {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)
  const secret = Deno.env.get('CRON_SECRET')
  if (!secret || secret.length < 32) return json({ error: 'CRON_SECRET is not set' }, 500)
  const header = req.headers.get('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!(await sameSecret(token, secret))) return json({ error: 'Unauthorized' }, 401)
  return null
}

export function env(name: string): string {
  const v = Deno.env.get(name)
  if (!v) throw new Error(`${name} is not set`)
  return v
}

export function adminClient(): Admin {
  const key = Deno.env.get('SUPABASE_SECRET_KEY') ?? env('SUPABASE_SERVICE_ROLE_KEY')
  return createClient<Database>(env('SUPABASE_URL'), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export interface RunError {
  url?: string
  message: string
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

/** One scrape_runs row per call. finish() is safe to call once, even after a failure. */
export async function startRun(db: Admin, job: string) {
  const { data, error } = await db.from('scrape_runs').insert({ job }).select('id').single()
  if (error) throw new Error(`Could not log the run: ${error.message}`)
  const id = data.id
  const errors: RunError[] = []

  return {
    errors,
    async finish(found: number, upserted: number) {
      const { error } = await db.from('scrape_runs').update({
        finished_at: new Date().toISOString(),
        items_found: found,
        items_upserted: upserted,
        errors: errors.length ? (errors as unknown as Json) : null,
      }).eq('id', id)
      if (error) console.error(`[${job}] could not finish run ${id}: ${error.message}`)
    },
  }
}

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
