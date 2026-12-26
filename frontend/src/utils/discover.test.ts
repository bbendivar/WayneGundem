import { expect, it } from 'vitest'
import { mix } from './discover'

it('gruplardan sırayla alır, aynı tohumda aynı sırayı verir', () => {
  const groups = [Array.from({ length: 50 }, (_, i) => `a${i}`), ['b1', 'b2'], []]
  const picked = mix(groups, 6, 7)
  expect(picked).toHaveLength(6)
  expect(picked.filter((id) => id.startsWith('b'))).toHaveLength(2)
  expect(new Set(picked).size).toBe(6)
  expect(mix(groups, 6, 7)).toEqual(picked)
  expect(mix(groups, 6, 8)).not.toEqual(picked)
  expect(mix([['x']], 5, 1)).toEqual(['x'])
})
