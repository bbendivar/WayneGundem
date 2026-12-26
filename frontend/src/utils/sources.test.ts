import { expect, it } from 'vitest'
import type { Publisher } from '@/types/api'
import { isSourceOpen, toggleSource } from './sources'

const aa: Publisher = {
  source: { id: 'aa', name: 'AA', url: 'https://a.example' },
  language: 'tr',
  categories: ['turkey', 'sports'],
}

it('kaynağı yalnızca bir bölümde kapatıp açar', () => {
  const closed = toggleSource([], aa, 'sports', false)
  expect(closed).toEqual(['sports:aa'])
  expect(isSourceOpen(closed, 'aa', 'sports')).toBe(false)
  expect(isSourceOpen(closed, 'aa', 'turkey')).toBe(true)
  expect(toggleSource(closed, aa, 'sports', true)).toEqual([])
})

it('her yerde kapalı kaynak bir bölümde açılınca öbüründe kapalı kalır', () => {
  expect(toggleSource(['aa', 'bbc'], aa, 'sports', true)).toEqual(['bbc', 'turkey:aa'])
})
