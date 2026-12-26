import { Button } from '@/components/ui/button'

/** Beklenmeyen bir çizim hatasında yönlendiricinin gösterdiği sayfa. */
export function ErrorPage() {
  return (
    <main className="mx-auto max-w-md space-y-3 p-8">
      <h1 className="text-xl font-semibold">Beklenmeyen bir hata oluştu</h1>
      <p className="text-sm text-muted-foreground">Sayfayı yenilemek sorunu çözebilir.</p>
      <Button onClick={() => window.location.reload()}>Sayfayı yenile</Button>
    </main>
  )
}
