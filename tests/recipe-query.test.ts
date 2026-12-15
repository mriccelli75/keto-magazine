import { describe, expect, it } from 'vitest'
import { parseRecipeQuery } from '../app/utils/taxonomy'

describe('parseRecipeQuery', () => {
  it('reads dish and protein', () => {
    const f = parseRecipeQuery({ dish: 'pizza', protein: 'chicken' })
    expect(f.dish).toBe('pizza')
    expect(f.protein).toBe('chicken')
  })

  it('ignores unknown or repeated values', () => {
    expect(parseRecipeQuery({ dish: 'sushi', protein: 'tofu' })).toMatchObject({ dish: null, protein: null })
    expect(parseRecipeQuery({ dish: ['tacos', 'pizza'] }).dish).toBe('tacos')
  })

  it('leaves everything off for an empty query', () => {
    expect(parseRecipeQuery({})).toEqual({ cuisine: null, dish: null, protein: null, maxCarbs: null, maxTime: null, sort: 'top', page: 1 })
  })
})
