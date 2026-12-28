import { describe, expect, it } from 'vitest'
import { articlePagesToRefresh } from '../shared/utils/revalidate'

const draft = (slug: string) => ({ slug, status: 'draft' as const })
const live = (slug: string) => ({ slug, status: 'published' as const })
const withPayloads = (pages: string[]) => pages.flatMap(p => [p, `${p.replace(/\/$/, '')}/_payload.json`])

describe('articlePagesToRefresh', () => {
  it('refreshes the article, the list and the home page on publish', () => {
    expect(articlePagesToRefresh(draft('lo-mein'), live('lo-mein'))).toEqual(withPayloads(['/articles/lo-mein', '/articles', '/']))
    expect(articlePagesToRefresh(null, live('lo-mein'))).toEqual(withPayloads(['/articles/lo-mein', '/articles', '/']))
  })
  it('refreshes on edit, unpublish and delete of a published article', () => {
    expect(articlePagesToRefresh(live('a'), live('a'))).toEqual(withPayloads(['/articles/a', '/articles', '/']))
    expect(articlePagesToRefresh(live('a'), draft('a'))).toEqual(withPayloads(['/articles/a', '/articles', '/']))
    expect(articlePagesToRefresh(live('a'), null)).toEqual(withPayloads(['/articles/a', '/articles', '/']))
  })
  it('refreshes both addresses when the slug changes', () => {
    expect(articlePagesToRefresh(live('old'), live('new'))).toEqual(withPayloads(['/articles/old', '/articles/new', '/articles', '/']))
  })
  it('pairs each page with its data file', () => {
    expect(articlePagesToRefresh(null, live('a'))).toEqual([
      '/articles/a', '/articles/a/_payload.json', '/articles', '/articles/_payload.json', '/', '/_payload.json',
    ])
  })
  it('leaves the cache alone for drafts', () => {
    expect(articlePagesToRefresh(draft('a'), draft('b'))).toEqual([])
    expect(articlePagesToRefresh(null, draft('a'))).toEqual([])
    expect(articlePagesToRefresh(draft('a'), null)).toEqual([])
  })
})
