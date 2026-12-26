import { useEffect, useState } from 'react'
import { changeWidgets, parseLayouts, presetOf, type LayoutId } from '@/utils/layouts'
import { resetWidgets, type Widget } from '@/utils/widgets'

export const GENERAL_KEY = 'gundem-anasayfa'
export const LAYOUTS_KEY = 'gundem-duzenler'

function read() {
  try {
    return parseLayouts(localStorage.getItem(GENERAL_KEY), localStorage.getItem(LAYOUTS_KEY))
  } catch {
    return parseLayouts(null, null)
  }
}

/** Ana sayfa düzenleri; bu tarayıcıda saklanır. */
export function useLayouts() {
  const [state, setState] = useState(read)
  useEffect(() => {
    try {
      const { genel, ...others } = state.widgets
      localStorage.setItem(GENERAL_KEY, JSON.stringify(genel))
      localStorage.setItem(LAYOUTS_KEY, JSON.stringify({ active: state.active, widgets: others }))
    } catch {
      // Depolama kapalıysa düzen yalnızca bu oturumda geçerli olur.
    }
  }, [state])

  const setWidgets = (widgets: Widget[]) => setState((current) => changeWidgets(current, widgets))
  return {
    active: state.active,
    widgets: state.widgets[state.active],
    setWidgets,
    setActive: (active: LayoutId) => setState((current) => ({ ...current, active })),
    reset: () => setWidgets(resetWidgets(state.widgets[state.active], presetOf(state.active))),
  }
}
