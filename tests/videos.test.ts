import { describe, expect, it } from 'vitest'
import { parseVideoShow, VIDEO_PAGE_SIZE, VIDEO_SHOW_MAX } from '../app/utils/videos'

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
