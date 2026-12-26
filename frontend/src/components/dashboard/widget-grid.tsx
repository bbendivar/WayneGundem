import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useColumnCount } from '@/hooks/use-column-count'

const ROW = 2
const GAP = 16

function Cell({ span, children }: { span: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [rows, setRows] = useState(1)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setRows(Math.ceil((element.offsetHeight + GAP) / ROW))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="min-w-0" style={{ gridColumn: `span ${span}`, gridRow: `span ${rows}` }}>
      <div ref={ref}>{children}</div>
    </div>
  )
}

type WidgetGridProps<T> = {
  items: T[]
  widthOf: (item: T) => number
  children: (item: T) => ReactNode
}

/**
 * Farklı genişlik ve yükseklikteki bölümleri boşluk bırakmadan dizer. Her bölüm, ölçülen
 * yüksekliği kadar ince satır kaplar; tarayıcı sıradakini sığdığı en üst boşluğa koyar.
 */
export function WidgetGrid<T extends { id: string }>({ items, widthOf, children }: WidgetGridProps<T>) {
  const columns = useColumnCount()
  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: ROW,
        gridAutoFlow: 'dense',
        columnGap: GAP,
      }}
    >
      {items.map((item) => (
        <Cell key={item.id} span={Math.min(widthOf(item), columns)}>
          {children(item)}
        </Cell>
      ))}
    </div>
  )
}
