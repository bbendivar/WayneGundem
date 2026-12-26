import { useEffect, type ReactNode } from 'react'

export function PageHeader({
  title,
  eyebrow,
  children,
}: {
  title: string
  eyebrow?: string
  children?: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} · GÜNDEM`
    return () => {
      document.title = 'GÜNDEM'
    }
  }, [title])

  return (
    <div className="mb-4">
      {eyebrow && (
        <p className="glass mb-2 flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
          <span aria-hidden="true" className="size-2 rounded-full bg-destructive" />
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="mt-1 text-sm text-muted-foreground">{children}</p>}
    </div>
  )
}
