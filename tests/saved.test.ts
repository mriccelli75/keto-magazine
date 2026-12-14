import { describe, expect, it } from 'vitest'
import {
  SAVED_LIMIT, addSaved, decodeShare, encodeShare, mergeSaved, parseSaved, removeSaved, serializeSaved,
} from '../shared/utils/saved'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

describe('parseSaved', () => {
  it('reads what serializeSaved writes, newest first', () => {
    const items = [{ id: id(1), at: 10 }, { id: id(2), at: 20 }]
    expect(parseSaved(serializeSaved(items))).toEqual([{ id: id(2), at: 20 }, { id: id(1), at: 10 }])
  })

  it('returns an empty list for missing or broken storage', () => {
    expect(parseSaved(null)).toEqual([])
    expect(parseSaved('not json')).toEqual([])
    expect(parseSaved('{"id":"x"}')).toEqual([])
  })

  it('drops bad ids and repeats', () => {
    const raw = JSON.stringify([{ id: id(1), at: 1 }, { id: 'nope', at: 2 }, { id: id(1), at: 3 }, null, 'x'])
    expect(parseSaved(raw)).toEqual([{ id: id(1), at: 1 }])
  })
})

describe('addSaved and removeSaved', () => {
  it('adds to the top and ignores a recipe already saved', () => {
    const one = addSaved([], id(1), 1)
    const two = addSaved(one, id(2), 2)
    expect(two.map(i => i.id)).toEqual([id(2), id(1)])
    expect(addSaved(two, id(1), 3)).toBe(two)
  })

  it('drops the oldest when the list is full', () => {
    let items = Array.from({ length: SAVED_LIMIT }, (_, n) => ({ id: id(n), at: SAVED_LIMIT - n }))
    items = addSaved(items, id(999), 1000)
    expect(items).toHaveLength(SAVED_LIMIT)
    expect(items[0]!.id).toBe(id(999))
    expect(items.some(i => i.id === id(SAVED_LIMIT - 1))).toBe(false)
  })

  it('removes by id', () => {
    expect(removeSaved([{ id: id(1), at: 1 }, { id: id(2), at: 2 }], id(1))).toEqual([{ id: id(2), at: 2 }])
  })
})

describe('mergeSaved', () => {
  it('puts new shared recipes on top in shared order and keeps existing ones', () => {
    const mine = [{ id: id(1), at: 5 }]
    const merged = mergeSaved(mine, [id(2), id(1), id(3)], 100)
    expect(merged.map(i => i.id)).toEqual([id(2), id(3), id(1)])
  })
})

describe('share links', () => {
  it('round-trips a list of ids', () => {
    expect(decodeShare(encodeShare([id(1), id(2)]))).toEqual([id(1), id(2)])
  })

  it('ignores junk, repeats and non-strings', () => {
    expect(decodeShare(`${id(1)},bad,,${id(1)}, ${id(2).toUpperCase()}`)).toEqual([id(1), id(2)])
    expect(decodeShare(['a'])).toEqual([])
    expect(decodeShare(undefined)).toEqual([])
  })

  it('caps the list', () => {
    const many = Array.from({ length: SAVED_LIMIT + 5 }, (_, n) => id(n))
    expect(decodeShare(many.join(','))).toHaveLength(SAVED_LIMIT)
  })
})
