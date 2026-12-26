import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

/** Yana kaydırılan liste. Dokunarak, tekerlekle ya da düğmelerle ilerler. */
export function Slider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  useEffect(() => {
    const list = ref.current
    if (!list) return
    const update = () =>
      setEdges({
        start: list.scrollLeft <= 1,
        end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
      })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(list)
    list.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      list.removeEventListener('scroll', update)
    }
  }, [children])

  const move = (direction: 1 | -1) => {
    const list = ref.current
    list?.scrollBy({ left: direction * list.clientWidth * 0.85, behavior: 'smooth' })
  }

  return (
    <div>
      <ul ref={ref} className="snap-row">
        {children}
      </ul>
      {!(edges.start && edges.end) && (
        <div className="mt-1 flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Geri kaydır"
            aria-disabled={edges.start}
            className="rounded-full aria-disabled:opacity-35"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="İleri kaydır"
            aria-disabled={edges.end}
            className="rounded-full aria-disabled:opacity-35"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}
