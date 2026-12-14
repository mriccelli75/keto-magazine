import { describe, expect, it } from 'vitest'
import { checkArticle, checkCollection, ilikePattern, imageUrlPrefix, isOwnImageUrl, isUuid, slugify, sniffImage } from '../shared/utils/admin'

const SB = 'https://abc.supabase.co'
const IMG = `${imageUrlPrefix(SB)}0b0e6a52-3c1d-4b8e-9f6a-2d1c0e9b7a11.jpg`

const valid = { title: 'Orange chicken, minus the sugar', slug: 'orange-chicken', dek: null, body_md: 'Hello', tags: [], status: 'draft' }

describe('slugify', () => {
  it('makes readable addresses', () => {
    expect(slugify('Orange chicken, minus the sugar!')).toBe('orange-chicken-minus-the-sugar')
    expect(slugify('  Café crème & jalapeño  ')).toBe('cafe-creme-and-jalapeno')
    expect(slugify('---')).toBe('')
  })
  it('caps the length without a trailing hyphen', () => {
    const s = slugify('word '.repeat(40))
    expect(s.length).toBeLessThanOrEqual(80)
    expect(s.endsWith('-')).toBe(false)
  })
})

describe('checkArticle', () => {
  it('accepts a clean article and tidies it', () => {
    const r = checkArticle({ ...valid, title: '  Orange   chicken ', tags: ['Chinese', 'chinese ', ''], hero_image: IMG }, SB)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.title).toBe('Orange chicken')
      expect(r.value.tags).toEqual(['chinese'])
      expect(r.value.hero_image).toBe(IMG)
      expect(r.value.status).toBe('draft')
    }
  })

  it('reports missing and malformed fields', () => {
    const r = checkArticle({ slug: 'Bad Slug', body_md: '', status: 'live' }, SB)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['body_md', 'slug', 'status', 'title'])
  })

  it('rejects images that are not ours', () => {
    for (const hero of [
      'https://evil.example/x.jpg',
      'javascript:alert(1)',
      `${imageUrlPrefix(SB)}../other-bucket/x.jpg`,
      `${imageUrlPrefix(SB)}0b0e6a52-3c1d-4b8e-9f6a-2d1c0e9b7a11.svg`,
      `${SB}/storage/v1/object/public/other/0b0e6a52-3c1d-4b8e-9f6a-2d1c0e9b7a11.jpg`,
    ]) {
      expect(checkArticle({ ...valid, hero_image: hero }, SB).ok).toBe(false)
    }
    expect(isOwnImageUrl(IMG, SB)).toBe(true)
  })

  it('enforces tag and length limits', () => {
    expect(checkArticle({ ...valid, tags: Array.from({ length: 9 }, (_, i) => `t${i}`) }, SB).ok).toBe(false)
    expect(checkArticle({ ...valid, title: 'x'.repeat(141) }, SB).ok).toBe(false)
    expect(checkArticle({ ...valid, tags: 'keto' }, SB).ok).toBe(false)
  })

  it('handles junk input', () => {
    expect(checkArticle(null, SB).ok).toBe(false)
    expect(checkArticle('text', SB).ok).toBe(false)
  })
})

describe('ilikePattern', () => {
  it('escapes wildcards and strips filter syntax', () => {
    expect(ilikePattern('pizza')).toBe('%pizza%')
    expect(ilikePattern('100%_off')).toBe('%100\\%\\_off%')
    expect(ilikePattern('a),title.eq.(b')).toBe('%a title.eq. b%')
    expect(ilikePattern('   ')).toBeNull()
  })
})

describe('sniffImage', () => {
  const bytes = (...b: number[]) => new Uint8Array(b)
  const text = (s: string) => new TextEncoder().encode(s)
  it('recognises real images', () => {
    expect(sniffImage(bytes(0xFF, 0xD8, 0xFF, 0xE0))?.ext).toBe('jpg')
    expect(sniffImage(bytes(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))?.ext).toBe('png')
    expect(sniffImage(text('RIFF\0\0\0\0WEBPVP8 '))?.ext).toBe('webp')
  })
  it('rejects everything else', () => {
    expect(sniffImage(text('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull()
    expect(sniffImage(text('<!doctype html><script>alert(1)</script>'))).toBeNull()
    expect(sniffImage(text('GIF89a'))).toBeNull()
    expect(sniffImage(bytes())).toBeNull()
  })
})

describe('isUuid', () => {
  it('accepts only uuids', () => {
    expect(isUuid('0b0e6a52-3c1d-4b8e-9f6a-2d1c0e9b7a11')).toBe(true)
    expect(isUuid('1')).toBe(false)
    expect(isUuid(null)).toBe(false)
  })
})

describe('checkCollection', () => {
  const rid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const base = { title: '  Keto pizza   crusts ', slug: 'keto-pizza-crusts', dek: '', intro_md: 'Why these.', ranked: true, status: 'draft', items: [] as unknown[] }

  it('cleans a valid draft, which may have no recipes yet', () => {
    const r = checkCollection(base)
    expect(r).toEqual({ ok: true, value: { title: 'Keto pizza crusts', slug: 'keto-pizza-crusts', dek: null, intro_md: 'Why these.', ranked: true, status: 'draft', items: [] } })
  })

  it('keeps recipe order and trims notes', () => {
    const r = checkCollection({ ...base, items: [{ recipe_id: rid(2), note: ' Crispiest. ' }, { recipe_id: rid(1), note: '' }] })
    expect(r.ok && r.value.items).toEqual([{ recipe_id: rid(2), note: 'Crispiest.' }, { recipe_id: rid(1), note: null }])
  })

  it('needs enough recipes to publish', () => {
    const r = checkCollection({ ...base, status: 'published', items: [{ recipe_id: rid(1) }] })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors.items).toMatch(/at least 3/)
  })

  it('rejects bad ids, repeats, long notes and a missing title', () => {
    expect(checkCollection({ ...base, items: [{ recipe_id: 'x' }] }).ok).toBe(false)
    expect(checkCollection({ ...base, items: [{ recipe_id: rid(1) }, { recipe_id: rid(1) }] }).ok).toBe(false)
    expect(checkCollection({ ...base, items: [{ recipe_id: rid(1), note: 'a'.repeat(401) }] }).ok).toBe(false)
    const r = checkCollection({ ...base, title: ' ' })
    expect(!r.ok && r.errors.title).toBe('Add a title.')
  })

  it('rejects a non-boolean ranked flag and non-list items', () => {
    expect(checkCollection({ ...base, ranked: 'yes' }).ok).toBe(false)
    expect(checkCollection({ ...base, items: 'nope' }).ok).toBe(false)
  })
})
