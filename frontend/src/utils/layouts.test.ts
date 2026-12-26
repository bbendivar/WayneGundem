import { expect, it } from 'vitest'
import { changeWidgets, parseLayouts, presetOf } from './layouts'
import { DEFAULT_WIDGETS } from './widgets'

const feed = { id: 'feed:https://a.example/rss', title: 'A', visible: true }

it('eski kayıt "Genel" düzeni olarak açılır', () => {
  const state = parseLayouts(JSON.stringify([{ id: 'news:world', visible: true }]), null)
  expect(state.active).toBe('genel')
  expect(state.widgets.genel[0].id).toBe('news:world')
  expect(state.widgets.spor).toEqual(presetOf('spor'))
})

it('hazır düzen yalnızca seçilen bölümleri açar, gerisi listede kalır', () => {
  const sport = presetOf('spor')
  expect(sport).toHaveLength(DEFAULT_WIDGETS.length)
  expect(sport.filter(({ visible }) => visible).map(({ id }) => id)).toEqual([
    'team',
    'matches',
    'fixtures',
    'table',
    'f1',
    'news:sports',
    'followed',
  ])
})

it('eklenen ve silinen kaynak öbür düzenlere yansır, bölüm ayarları yansımaz', () => {
  const start = parseLayouts(null, null)
  const added = changeWidgets(start, [feed, ...start.widgets.genel])
  expect(added.widgets.oyun).toContainEqual({ ...feed, visible: false })
  const merged = changeWidgets(added, [{ ...feed, into: 'gaming' }, ...start.widgets.genel])
  expect(merged.widgets.oyun).toContainEqual({ ...feed, into: 'gaming', visible: true })
  const removed = changeWidgets(merged, start.widgets.genel)
  expect(removed.widgets.oyun).toEqual(start.widgets.oyun)
})

it('adresi değişen kaynak öbür düzenlerde de değişir', () => {
  const start = parseLayouts(null, null)
  const added = changeWidgets(start, [feed, ...start.widgets.genel])
  const moved = { ...feed, id: 'feed:https://b.example/rss' }
  const ids = changeWidgets(added, [moved, ...start.widgets.genel]).widgets.spor.map(({ id }) => id)
  expect(ids).toContain(moved.id)
  expect(ids).not.toContain(feed.id)
})
