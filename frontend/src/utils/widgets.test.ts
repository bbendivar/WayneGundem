import { expect, it } from 'vitest'
import { displayOf } from './display'
import { DEFAULT_WIDGETS, metaOf, moveWidget, parseWidgets, resetWidgets } from './widgets'

const ids = (widgets: { id: string }[]) => widgets.map(({ id }) => id)
const feed = { id: 'feed:https://a.example/rss', title: 'A', visible: false }

it('bozuk ya da boş kayıtta varsayılan düzeni verir', () => {
  for (const raw of [null, '', '{', '{"a":1}', '[{"id":3}]']) {
    expect(parseWidgets(raw)).toEqual(DEFAULT_WIDGETS)
  }
})

it('kayıtlı sırayı korur, tanınmayanı atar, yeni bölümü sona ekler', () => {
  const stored = [
    feed,
    { id: 'matches', visible: false },
    { id: 'eski-bolum', title: 'Eski', visible: true },
    { id: 'source:trt', visible: true },
    { id: 'matches', visible: false },
  ]
  const widgets = parseWidgets(JSON.stringify(stored))
  expect(widgets.slice(0, 2)).toEqual([feed, { id: 'matches', visible: false }])
  expect(widgets).toHaveLength(DEFAULT_WIDGETS.length + 1)
  expect(ids(widgets)).not.toContain('eski-bolum')
})

it('bölümü taşır, sınır dışına taşımaz', () => {
  const [a, b, c] = ids(DEFAULT_WIDGETS)
  expect(ids(moveWidget(DEFAULT_WIDGETS, a, 2)).slice(0, 3)).toEqual([b, c, a])
  expect(moveWidget(DEFAULT_WIDGETS, a, -1)).toBe(DEFAULT_WIDGETS)
})

it('varsayılana dönünce eklenen kaynak silinmez', () => {
  expect(resetWidgets([feed, ...DEFAULT_WIDGETS])).toEqual([...DEFAULT_WIDGETS, { ...feed, visible: true }])
})

it('görünüm ayarını saklar, bozuk alanı yok sayar', () => {
  const stored = [{ id: 'giveaways', visible: true, style: { view: 'slider', width: 9, images: false, count: 99 } }]
  const [widget] = parseWidgets(JSON.stringify(stored))
  expect(displayOf(widget)).toEqual({ width: 3, view: 'slider', images: false, shape: 'wide', header: true, footer: true, labels: true, chart: false, teams: 'all', hiddenLeagues: [], channels: true, results: true, league: '4339', magnitude: 3, count: 6 })
  const broken = parseWidgets('[{"id":"deals","visible":true,"style":"x"}]')
  expect(broken[0]).toMatchObject({ id: 'deals', visible: true })
  expect(displayOf(resetWidgets([widget]).find(({ id }) => id === 'giveaways')!).view).toBe('cards')
})

it('eklenen kaynağın adını ve bağlantısını kullanır', () => {
  expect(metaOf(feed).title).toBe('A')
  expect(metaOf({ id: 'source:trt', title: 'TRT Haber', visible: true }).more?.to).toBe('/haberler?source=trt')
})
