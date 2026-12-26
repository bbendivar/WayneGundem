import { cn } from 'cn'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

export type TabLink = { label: string; to: string; active: boolean }

export function TabLinks({ label, tabs }: { label: string; tabs: TabLink[] }) {
  const navRef = useRef<HTMLElement>(null)
  const activeTo = tabs.find((tab) => tab.active)?.to

  // Dar ekranda seçili sekme görünür alanın dışında kalmasın.
  useEffect(() => {
    const nav = navRef.current
    const link = nav?.querySelector<HTMLElement>('[aria-current]')
    if (nav && link) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2
  }, [activeTo])

  return (
    <nav ref={navRef} aria-label={label} className="relative -mx-4 mb-4 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      <ul className="flex gap-1">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <Link
              to={tab.to}
              preventScrollReset
              aria-current={tab.active ? 'page' : undefined}
              className={cn(
                'block rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap',
                tab.active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
