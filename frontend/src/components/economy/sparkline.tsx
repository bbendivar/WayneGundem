import { useHistory } from '@/hooks/queries'
import { scale } from '@/utils/chart'

/** Son 30 günün küçük çizgisi; veri yoksa yer kaplamaz. */
export function Sparkline({ code }: { code: string }) {
  const points = useHistory(code, 30).data?.data.items ?? []
  if (points.length < 2) return null
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-6 w-12 shrink-0 text-primary"
    >
      <path
        d={scale(points).path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
