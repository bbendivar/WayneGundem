import { useEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { SearchForm } from '@/components/search/search-form'

export function HeaderSearch() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const inputRef = useRef<HTMLInputElement>(null)
  const isSearchPage = pathname === '/arama'

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  return (
    <SearchForm
      inputRef={inputRef}
      shortcut="Ctrl K"
      label="Sitede ara"
      placeholder="Haber, oyun ara"
      value={isSearchPage ? (params.get('q') ?? '') : ''}
      onSearch={(q) => {
        // Arama sayfasındayken seçili filtreler korunur.
        const next = new URLSearchParams(isSearchPage ? params : undefined)
        next.set('q', q)
        void navigate(`/arama?${next}`)
      }}
    />
  )
}
