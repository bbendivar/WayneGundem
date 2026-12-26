import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { downloadFile } from '@/utils/download'
import { createBackup, readBackup, restoreBackup, type Backup as BackupData } from '@/utils/backup'

function download() {
  const name = `gundem-yedek-${new Date().toLocaleDateString('sv')}.json`
  downloadFile(name, 'application/json', JSON.stringify(createBackup(localStorage), null, 2))
}

/** Düzenleri, tercihleri ve kaydedilenleri dosyaya yazar, dosyadan geri yükler. */
export function Backup() {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ name: string; backup: BackupData }>()
  const [problem, setProblem] = useState('')

  const choose = async (file: File | undefined) => {
    if (!file) return
    const backup = readBackup(await file.text())
    setPending(backup ? { name: file.name, backup } : undefined)
    setProblem(backup ? '' : 'Bu dosya bir GÜNDEM yedeği değil.')
  }
  const restore = () => {
    if (!pending) return
    try {
      restoreBackup(pending.backup, localStorage)
      window.location.reload()
    } catch {
      setProblem('Tarayıcı yedeği kaydedemedi; depolama kapalı ya da dolu.')
    }
  }

  return (
    <section aria-label="Yedek">
      <p className="mb-2 text-xs text-muted-foreground">
        Düzenler, tercihler, kaydedilenler ve istek listesi dosyaya yazılır; başka tarayıcıda açabilirsiniz.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={download}>
          <Download />
          Yedeği indir
        </Button>
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <Upload />
          Yedekten yükle
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          aria-label="Yedek dosyası"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            void choose(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      {pending && (
        <div role="alert" className="mt-3 rounded-xl border bg-card-solid p-3 text-sm">
          <p className="mb-2">
            <strong className="break-all">{pending.name}</strong> yüklenirse bu tarayıcıdaki düzenin, tercihlerin ve
            kaydedilenlerin yerine geçer.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={restore}>
              Yükle ve değiştir
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPending(undefined)}>
              Vazgeç
            </Button>
          </div>
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {problem}
        </p>
      )}
    </section>
  )
}
