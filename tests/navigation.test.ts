import { describe, expect, it } from 'vitest'
import { MAIN_LINKS, inSection } from '../app/utils/navigation'

const takeout = MAIN_LINKS.find(l => l.to === '/takeout')!.section

describe('inSection', () => {
  it('matches the landing page and pages under it', () => {
    expect(inSection('/recipes', ['/recipes'])).toBe(true)
    expect(inSection('/recipes/dinner', ['/recipes'])).toBe(true)
  })

  it('does not match a path that only shares a prefix', () => {
    expect(inSection('/recipes-old', ['/recipes'])).toBe(false)
    expect(inSection('/', ['/recipes'])).toBe(false)
  })

  it('counts cuisine pages as part of Takeout', () => {
    expect(inSection('/cuisine/mexican', takeout)).toBe(true)
  })
})
