/**
 * Input rules for the admin area. Used by server/api/admin/* to validate every write, and by
 * the editor to show the same limits before saving. Pure functions, tested in tests/admin.test.ts.
 */

export const ARTICLE_LIMITS = {
  title: 140,
  slug: 80,
  dek: 300,
  body: 100_000,
  tags: 8,
  tag: 30,
} as const

export const IMAGE_BUCKET = 'article-images'
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

export type ArticleStatus = 'draft' | 'published'

export interface ArticleInput {
  title: string
  slug: string
  dek: string | null
  body_md: string
  hero_image: string | null
  tags: string[]
  status: ArticleStatus
}

/** "Orange chicken, minus the sugar!" -> "orange-chicken-minus-the-sugar" */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ARTICLE_LIMITS.slug)
    .replace(/-+$/g, '')
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Control characters other than tab, line feed and carriage return.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g

function cleanText(v: unknown): string | null {
  if (typeof v !== 'string') return null
  return v.replace(CONTROL, '').trim()
}

/** The public URL prefix for our bucket, e.g. https://<ref>.supabase.co/storage/v1/object/public/article-images/ */
export function imageUrlPrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${IMAGE_BUCKET}/`
}

/** True only for an image we uploaded: our bucket, a uuid file name, a known extension. */
export function isOwnImageUrl(url: string, supabaseUrl: string): boolean {
  const prefix = imageUrlPrefix(supabaseUrl)
  if (!url.startsWith(prefix)) return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(url.slice(prefix.length))
}

export type Checked<T> = { ok: true, value: T } | { ok: false, errors: Record<string, string> }

/** Validates an article from the editor. Returns clean values or a message per field. */
export function checkArticle(raw: unknown, supabaseUrl: string): Checked<ArticleInput> {
  const errors: Record<string, string> = {}
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>

  const title = cleanText(r.title)?.replace(/\s+/g, ' ') ?? ''
  if (!title) errors.title = 'Add a title.'
  else if (title.length > ARTICLE_LIMITS.title) errors.title = `Keep the title under ${ARTICLE_LIMITS.title} characters.`

  const slug = cleanText(r.slug) ?? ''
  if (!slug) errors.slug = 'Add a web address.'
  else if (slug.length > ARTICLE_LIMITS.slug || !SLUG_RE.test(slug)) {
    errors.slug = 'Use lowercase letters, numbers and single hyphens only.'
  }

  const dekRaw = cleanText(r.dek)?.replace(/\s+/g, ' ') ?? ''
  if (r.dek !== null && r.dek !== undefined && typeof r.dek !== 'string') errors.dek = 'The standfirst must be text.'
  else if (dekRaw.length > ARTICLE_LIMITS.dek) errors.dek = `Keep the standfirst under ${ARTICLE_LIMITS.dek} characters.`

  const body = cleanText(r.body_md) ?? ''
  if (!body) errors.body_md = 'Write the article before saving.'
  else if (body.length > ARTICLE_LIMITS.body) errors.body_md = 'The article is too long to save.'

  let hero: string | null = null
  if (r.hero_image !== null && r.hero_image !== undefined && r.hero_image !== '') {
    if (typeof r.hero_image !== 'string' || !isOwnImageUrl(r.hero_image, supabaseUrl)) {
      errors.hero_image = 'Upload the photo here rather than linking to it.'
    }
    else hero = r.hero_image
  }

  const tags: string[] = []
  if (r.tags !== undefined) {
    if (!Array.isArray(r.tags)) errors.tags = 'Tags must be a list.'
    else {
      for (const t of r.tags) {
        const tag = cleanText(t)?.toLowerCase().replace(/\s+/g, ' ')
        if (!tag) continue
        if (tag.length > ARTICLE_LIMITS.tag) { errors.tags = `Keep each tag under ${ARTICLE_LIMITS.tag} characters.`; break }
        if (!tags.includes(tag)) tags.push(tag)
      }
      if (tags.length > ARTICLE_LIMITS.tags) errors.tags = `Use at most ${ARTICLE_LIMITS.tags} tags.`
    }
  }

  const status = r.status === 'published' ? 'published' : r.status === 'draft' || r.status === undefined ? 'draft' : null
  if (!status) errors.status = 'Unknown status.'

  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: { title, slug, dek: dekRaw || null, body_md: body, hero_image: hero, tags, status: status! } }
}

/** Escape text for a PostgREST ilike pattern, and drop characters that would break the filter. */
export function ilikePattern(q: string): string | null {
  const s = q.replace(CONTROL, '').replace(/[(),"\\]/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 80)
  if (!s) return null
  return `%${s.replace(/[%_]/g, m => `\\${m}`)}%`
}

export type ImageKind = { mime: 'image/jpeg', ext: 'jpg' } | { mime: 'image/png', ext: 'png' } | { mime: 'image/webp', ext: 'webp' }

/** Recognise an image from its first bytes. Anything else (SVG, HTML, GIF, a renamed file) is null. */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  const at = (i: number) => bytes[i]
  if (bytes.length >= 3 && at(0) === 0xFF && at(1) === 0xD8 && at(2) === 0xFF) return { mime: 'image/jpeg', ext: 'jpg' }
  if (bytes.length >= 8 && [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].every((b, i) => at(i) === b)) {
    return { mime: 'image/png', ext: 'png' }
  }
  if (bytes.length >= 12
    && String.fromCharCode(at(0)!, at(1)!, at(2)!, at(3)!) === 'RIFF'
    && String.fromCharCode(at(8)!, at(9)!, at(10)!, at(11)!) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' }
  }
  return null
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID_RE.test(v)
}

// Collections ------------------------------------------------------------------------------

export const COLLECTION_LIMITS = {
  title: 140,
  slug: 80,
  dek: 300,
  intro: 6_000,
  note: 400,
  items: 30,
  /** A roundup of one or two recipes isn't a collection: publishing needs at least this many. */
  minPublished: 3,
} as const

export interface CollectionItemInput {
  recipe_id: string
  note: string | null
}

export interface CollectionInput {
  title: string
  slug: string
  dek: string | null
  intro_md: string
  ranked: boolean
  status: ArticleStatus
  items: CollectionItemInput[]
}

/** Validates a collection from the editor, including its recipes in order. */
export function checkCollection(raw: unknown): Checked<CollectionInput> {
  const errors: Record<string, string> = {}
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const L = COLLECTION_LIMITS

  const title = cleanText(r.title)?.replace(/\s+/g, ' ') ?? ''
  if (!title) errors.title = 'Add a title.'
  else if (title.length > L.title) errors.title = `Keep the title under ${L.title} characters.`

  const slug = cleanText(r.slug) ?? ''
  if (!slug) errors.slug = 'Add a web address.'
  else if (slug.length > L.slug || !SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only.'

  const dek = cleanText(r.dek)?.replace(/\s+/g, ' ') ?? ''
  if (r.dek !== null && r.dek !== undefined && typeof r.dek !== 'string') errors.dek = 'The standfirst must be text.'
  else if (dek.length > L.dek) errors.dek = `Keep the standfirst under ${L.dek} characters.`

  const intro = cleanText(r.intro_md) ?? ''
  if (r.intro_md !== undefined && typeof r.intro_md !== 'string') errors.intro_md = 'The intro must be text.'
  else if (intro.length > L.intro) errors.intro_md = `Keep the intro under ${L.intro.toLocaleString('en-US')} characters.`

  if (r.ranked !== undefined && typeof r.ranked !== 'boolean') errors.ranked = 'Ranked must be true or false.'
  const ranked = r.ranked === true

  const status = r.status === 'published' ? 'published' : r.status === 'draft' || r.status === undefined ? 'draft' : null
  if (!status) errors.status = 'Unknown status.'

  const items: CollectionItemInput[] = []
  if (!Array.isArray(r.items)) errors.items = 'Recipes must be a list.'
  else if (r.items.length > L.items) errors.items = `Use at most ${L.items} recipes.`
  else {
    for (const entry of r.items) {
      const e = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>
      if (!isUuid(e.recipe_id)) { errors.items = 'One of the recipes is not valid. Remove it and add it again.'; break }
      const id = e.recipe_id.toLowerCase()
      if (items.some(i => i.recipe_id === id)) { errors.items = 'A recipe is in the list twice.'; break }
      const note = cleanText(e.note)?.replace(/\s+/g, ' ') ?? ''
      if (note.length > L.note) { errors.items = `Keep each note under ${L.note} characters.`; break }
      items.push({ recipe_id: id, note: note || null })
    }
    if (!errors.items && status === 'published' && items.length < L.minPublished) {
      errors.items = `Add at least ${L.minPublished} recipes before publishing.`
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, value: { title, slug, dek: dek || null, intro_md: intro, ranked, status: status!, items } }
}
