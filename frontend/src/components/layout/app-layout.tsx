import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, ScrollRestoration } from 'react-router'
import { RateAlertBanner } from '@/components/economy/rate-alerts'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { NotificationWatcher } from '@/components/notifications/notification-watcher'
import { Brand } from './brand'
import { HeaderSearch } from './header-search'
import { SidebarContent } from './sidebar-content'

export function AppLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  return (
    <div className="min-h-dvh lg:grid mx-auto max-w-[108rem] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a
        href="#icerik"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        İçeriğe geç
      </a>
      <aside className="glass sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-[1.75rem] lg:flex">
        <div className="px-5 pt-5">
          <Brand />
        </div>
        <SidebarContent />
      </aside>
      <div className="min-w-0">
        <header className="glass sticky top-0 z-20 flex items-center gap-2 border-x-0 border-t-0 px-4 py-2.5 lg:top-3 lg:mx-6 lg:mt-3 lg:rounded-[1.75rem] lg:border lg:p-3">
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menüyü aç" className="-ml-2 lg:hidden">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 gap-0">
              <SheetHeader>
                <SheetTitle className="text-lg font-bold tracking-wide">GÜNDEM</SheetTitle>
                <SheetDescription className="sr-only">Sayfalar ve tema seçimi</SheetDescription>
              </SheetHeader>
              <SidebarContent onNavigate={() => setIsMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <Link to="/" className="rounded-md font-heading text-lg font-extrabold tracking-tight lg:hidden">
            Gündem
          </Link>
          <HeaderSearch />
        </header>
        <main id="icerik" tabIndex={-1} className="px-4 pt-5 pb-10 outline-none lg:px-6">
          <RateAlertBanner />
          <Outlet />
        </main>
      </div>
      <NotificationWatcher />
      <ScrollRestoration />
    </div>
  )
}
