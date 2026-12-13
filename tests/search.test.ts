import { describe, expect, it } from 'vitest'
import { cleanSearchQuery, SEARCH_MAX_LENGTH } from '../shared/utils/search'

describe('cleanSearchQuery', () => {
  it('returns empty for nothing to search', () => {
    expect(cleanSearchQuery(undefined)).toBe('')
    expect(cleanSearchQuery(null)).toBe('')
    expect(cleanSearchQuery('')).toBe('')
    expect(cleanSearchQuery('   \n\t ')).toBe('')
    expect(cleanSearchQuery(42)).toBe('')
  })

  it('trims and collapses whitespace', () => {
    expect(cleanSearchQuery('  lo   mein ')).toBe('lo mein')
    expect(cleanSearchQuery('egg\nroll\tbowl')).toBe('egg roll bowl')
  })

  it('drops control characters', () => {
    expect(cleanSearchQuery('piz\u0000za\u007f crust')).toBe('piz za crust')
  })

  it('keeps punctuation for the database to ignore', () => {
    expect(cleanSearchQuery('kung-pao "chicken"')).toBe('kung-pao "chicken"')
  })

  it('takes the first value when the query string repeats q', () => {
    expect(cleanSearchQuery(['tacos', 'pizza'])).toBe('tacos')
    expect(cleanSearchQuery([])).toBe('')
  })

  it('caps the length without a trailing space', () => {
    const s = cleanSearchQuery('word '.repeat(40))
    expect(s.length).toBeLessThanOrEqual(SEARCH_MAX_LENGTH)
    expect(s.endsWith(' ')).toBe(false)
  })
})
