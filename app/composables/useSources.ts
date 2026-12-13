import type { Database } from '~~/types/database.types'

/** Active sources for credits. The public can read only id, name, kind and base_url. */
export function useSources() {
  const client = useSupabaseClient<Database>()

  return useAsyncData('sources:credits', async () => {
    const { data, error } = await client
      .from('sources')
      .select('id, name, kind, base_url')
      .order('kind')
      .order('name')
    if (error) {
      console.error('[sources]', error.message)
      throw createError({ statusCode: 500, statusMessage: 'Our list of sources could not be loaded' })
    }
    return data
  })
}
