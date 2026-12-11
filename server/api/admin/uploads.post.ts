import { randomUUID } from 'node:crypto'
import { IMAGE_BUCKET, IMAGE_MAX_BYTES, imageUrlPrefix, sniffImage } from '#shared/utils/admin'

/**
 * Upload an article photo. The type comes from the file's first bytes, never its name or the
 * browser's label, so a renamed SVG or HTML file is refused. Stored as <uuid>.<ext> in the public
 * article-images bucket, served with the detected content type.
 */
export default defineEventHandler(async (event) => {
  const { db } = await requireAdmin(event, { body: 'multipart' })

  const length = Number(getHeader(event, 'content-length') ?? 0)
  if (length > IMAGE_MAX_BYTES + 64 * 1024) throw createError({ statusCode: 413, statusMessage: 'Photos must be under 5 MB' })

  const parts = await readMultipartFormData(event)
  const file = parts?.find(p => p.name === 'file' && p.data?.length)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Choose a photo to upload' })
  if (file.data.length > IMAGE_MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'Photos must be under 5 MB' })

  const kind = sniffImage(file.data)
  if (!kind) throw createError({ statusCode: 415, statusMessage: 'Use a JPEG, PNG or WebP photo' })

  const name = `${randomUUID()}.${kind.ext}`
  const { error } = await db.storage.from(IMAGE_BUCKET).upload(name, file.data, {
    contentType: kind.mime,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    console.error('[admin] upload failed', error.message)
    throw createError({ statusCode: 502, statusMessage: 'The photo could not be stored' })
  }
  setResponseStatus(event, 201)
  return { url: `${imageUrlPrefix(supabaseUrl(event))}${name}` }
})
