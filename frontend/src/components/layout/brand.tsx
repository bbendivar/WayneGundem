import { Newspaper } from 'lucide-react'
import { Link } from 'react-router'

export function Brand() {
  return (
    <Link to="/" className="flex w-fit items-center gap-3 rounded-2xl">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#1668e3] to-[#0c7f7a] text-white shadow-md"
      >
        <Newspaper className="size-5" />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-lg font-extrabold tracking-tight">Gündem</span>
        <span className="block text-xs text-muted-foreground">günlük haber özeti</span>
      </span>
    </Link>
  )
}
