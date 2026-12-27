import { describe, expect, it } from 'vitest'
import { DISHES } from '../app/utils/taxonomy'
import { parseVideoFilters, parseVideoShow, VIDEO_PAGE_SIZE, VIDEO_SHOW_MAX, videoFilterChoices } from '../app/utils/videos'

describe('parseVideoShow', () => {
  it('defaults to one page', () => {
    expect(parseVideoShow(undefined)).toBe(VIDEO_PAGE_SIZE)
    expect(parseVideoShow('')).toBe(VIDEO_PAGE_SIZE)
    expect(parseVideoShow('abc')).toBe(VIDEO_PAGE_SIZE)
    expect(parseVideoShow('-5')).toBe(VIDEO_PAGE_SIZE)
    expect(parseVideoShow('0')).toBe(VIDEO_PAGE_SIZE)
  })

  it('keeps whole pages', () => {
    expect(parseVideoShow('36')).toBe(36)
    expect(parseVideoShow(['24', '48'])).toBe(24)
  })

  it('rounds up to a whole page', () => {
    expect(parseVideoShow('13')).toBe(24)
    expect(parseVideoShow('35')).toBe(36)
  })

  it('caps the count', () => {
    expect(parseVideoShow('100000')).toBe(VIDEO_SHOW_MAX)
  })
})

describe('parseVideoFilters', () => {
  it('reads meal slugs, dishes and cuisines', () => {
    expect(parseVideoFilters({ meal: 'desserts', dish: 'pizza', cuisine: 'mexican' }))
      .toEqual({ meal: 'dessert', dish: 'pizza', cuisine: 'mexican' })
  })

  it('ignores anything invalid', () => {
    expect(parseVideoFilters({ meal: 'dessert', dish: 'cake', cuisine: 'other' }))
      .toEqual({ meal: null, dish: null, cuisine: null })
    expect(parseVideoFilters({})).toEqual({ meal: null, dish: null, cuisine: null })
  })
})

describe('videoFilterChoices', () => {
  const facets = [
    { facet: 'dish', value: 'bread', videos: 30 },
    { facet: 'dish', value: 'pizza', videos: 11 },
    { facet: 'dish', value: 'pasta', videos: 2 },
    { facet: 'cuisine', value: 'pasta', videos: 50 },
  ]

  it('offers only choices with enough videos, in taxonomy order', () => {
    expect(videoFilterChoices(facets, 'dish', DISHES, null).map(c => c.value)).toEqual(['pizza', 'bread'])
  })

  it('keeps the current choice even when it has few videos', () => {
    expect(videoFilterChoices(facets, 'dish', DISHES, 'pasta').map(c => c.value)).toEqual(['pizza', 'pasta', 'bread'])
    expect(videoFilterChoices(facets, 'dish', DISHES, 'salads').map(c => c.value)).toEqual(['pizza', 'salads', 'bread'])
  })
})
