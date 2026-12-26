import type { RouteObject } from 'react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { AiPage } from '@/pages/ai-page'
import { CalendarPage } from '@/pages/calendar-page'
import { DashboardPage } from '@/pages/dashboard-page'
import { DiscoverPage } from '@/pages/discover-page'
import { EconomyPage } from '@/pages/economy-page'
import { ErrorPage } from '@/pages/error-page'
import { EventsPage } from '@/pages/events-page'
import { GamesPage } from '@/pages/games-page'
import { NewsPage } from '@/pages/news-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { SavedPage } from '@/pages/saved-page'
import { SearchPage } from '@/pages/search-page'
import { SourcesPage } from '@/pages/sources-page'
import { SocialPage } from '@/pages/social-page'
import { SportsPage } from '@/pages/sports-page'
import { TechnologyPage } from '@/pages/technology-page'

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'kesfet', element: <DiscoverPage /> },
      { path: 'haberler', element: <NewsPage /> },
      { path: 'sosyal', element: <SocialPage /> },
      { path: 'yapay-zeka', element: <AiPage /> },
      { path: 'oyunlar', element: <GamesPage /> },
      { path: 'teknoloji', element: <TechnologyPage /> },
      { path: 'ekonomi', element: <EconomyPage /> },
      { path: 'spor', element: <SportsPage /> },
      { path: 'takvim', element: <CalendarPage /> },
      { path: 'etkinlikler', element: <EventsPage /> },
      { path: 'kaydedilenler', element: <SavedPage /> },
      { path: 'arama', element: <SearchPage /> },
      { path: 'kaynaklar', element: <SourcesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
