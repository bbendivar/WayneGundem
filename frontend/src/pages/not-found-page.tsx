import { Link } from 'react-router'
import { PageHeader } from '@/components/shared/page-header'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Sayfa bulunamadı">Bu adreste bir sayfa yok.</PageHeader>
      <Link to="/" className="text-sm text-primary underline underline-offset-4">
        Ana sayfaya dön
      </Link>
    </>
  )
}
