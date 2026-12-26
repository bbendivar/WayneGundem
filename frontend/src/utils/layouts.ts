import { z } from 'zod'
import { DEFAULT_WIDGETS, isAdded, parseWidgets, type Widget } from './widgets'

export const LAYOUTS = [
  { id: 'genel', label: 'Genel' },
  { id: 'sabah', label: 'Sabah' },
  { id: 'oyun', label: 'Oyun' },
  { id: 'spor', label: 'Spor' },
] as const
export type LayoutId = (typeof LAYOUTS)[number]['id']

type Choice = Pick<Widget, 'id' | 'style'>
const PRESETS: Record<Exclude<LayoutId, 'genel'>, Choice[]> = {
  sabah: [
    { id: 'weather' },
    { id: 'top' },
    { id: 'latest', style: { view: 'cards', width: 2, count: 6 } },
    { id: 'rates' },
    { id: 'followed' },
    { id: 'news:turkey' },
    { id: 'events' },
    { id: 'news:economy' },
  ],
  oyun: [
    { id: 'news:gaming', style: { view: 'cards', width: 2, count: 6 } },
    { id: 'wishlist' },
    { id: 'giveaways', style: { view: 'slider', count: 12 } },
    { id: 'deals', style: { count: 12 } },
    { id: 'news:technology' },
    { id: 'saved' },
  ],
  spor: [
    { id: 'team' },
    { id: 'matches' },
    { id: 'fixtures', style: { count: 20 } },
    { id: 'table' },
    { id: 'f1' },
    { id: 'news:sports', style: { count: 10 } },
    { id: 'followed' },
  ],
}

/** Hazır düzenin ilk hâli; seçilmeyen bölümler listede kapalı durur. */
export function presetOf(id: LayoutId): Widget[] {
  if (id === 'genel') return DEFAULT_WIDGETS
  const chosen = PRESETS[id]
  return [
    ...chosen.map((widget) => ({ ...widget, visible: true })),
    ...DEFAULT_WIDGETS.filter((widget) => !chosen.some((c) => c.id === widget.id)).map(
      (widget) => ({ ...widget, visible: false }),
    ),
  ]
}

export type LayoutState = { active: LayoutId; widgets: Record<LayoutId, Widget[]> }

const storedSchema = z.object({
  active: z.enum(['genel', 'sabah', 'oyun', 'spor']).catch('genel'),
  widgets: z.record(z.string(), z.unknown()).catch({}),
})

/** "Genel" kendi anahtarındadır; düzenler eklenmeden önceki kayıt böylece geçerli kalır. */
export function parseLayouts(general: string | null, others: string | null): LayoutState {
  let stored: z.infer<typeof storedSchema> = { active: 'genel', widgets: {} }
  try {
    stored = storedSchema.parse(JSON.parse(others ?? ''))
  } catch {
    // İlk açılış ya da bozuk kayıt
  }
  const read = (id: LayoutId) =>
    parseWidgets(JSON.stringify(stored.widgets[id] ?? null), presetOf(id))
  return {
    active: stored.active,
    widgets: {
      genel: parseWidgets(general),
      sabah: read('sabah'),
      oyun: read('oyun'),
      spor: read('spor'),
    },
  }
}

/** Etkin düzeni değiştirir; eklenen, silinen ve düzenlenen kaynaklar öbür düzenlere de yansır. */
export function changeWidgets(state: LayoutState, next: Widget[]): LayoutState {
  const before = state.widgets[state.active].filter(isAdded)
  const added = next.filter(isAdded)
  const gone = before.filter(({ id }) => !added.some((widget) => widget.id === id))
  const fresh = added.filter(({ id }) => !before.some((widget) => widget.id === id))
  // Adresi değişen kaynağın kimliği de değişir; öbür düzenlerde yerini korur.
  const renamed = gone.length === 1 && fresh.length === 1 ? gone[0].id : undefined

  const sync = (widgets: Widget[]) => {
    const kept = widgets.flatMap((widget) => {
      if (!isAdded(widget)) return [widget]
      const id = widget.id === renamed ? fresh[0].id : widget.id
      const current = added.find((other) => other.id === id)
      if (!current) return []
      const { title, into } = current
      return [{ ...widget, id, title, into, visible: widget.visible || (!!into && !widget.into) }]
    })
    const missing = added.filter(({ id }) => !kept.some((widget) => widget.id === id))
    return [...kept, ...missing.map((widget) => ({ ...widget, visible: !!widget.into }))]
  }
  const widgets = { ...state.widgets }
  for (const { id } of LAYOUTS) widgets[id] = id === state.active ? next : sync(widgets[id])
  return { ...state, widgets }
}
