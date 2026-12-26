import { Download, Heart } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ExternalLink } from '@/components/shared/external-link'
import { RemoteImage } from '@/components/shared/remote-image'
import type { AiModel, OpenModel } from '@/types/api'
import { formatCompact, formatDateTime, formatMoney, formatShortDay, toIstanbulDay } from '@/utils/format'

const MODALITY_LABELS: Record<string, string> = {
  text: 'metin',
  image: 'görsel',
  audio: 'ses',
  video: 'video',
  file: 'dosya',
}
const modalities = (values: string[]) =>
  values.map((value) => MODALITY_LABELS[value] ?? value).join(', ')

function priceText({ input_price, output_price }: AiModel) {
  if (input_price === null || output_price === null) return null
  if (input_price === 0 && output_price === 0) return 'Ücretsiz'
  return `${formatMoney(input_price, 'USD')} giriş, ${formatMoney(output_price, 'USD')} çıkış`
}

function NewModelCard({ model, compact }: { model: AiModel; compact: boolean }) {
  const price = priceText(model)
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-xl bg-secondary p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {model.organization} ·{' '}
            <time dateTime={model.released_at} title={formatDateTime(model.released_at)}>
              {formatShortDay(toIstanbulDay(new Date(model.released_at)))}
            </time>
          </p>
          <h3 className="mt-0.5 text-lg leading-tight font-bold tracking-tight break-words">
            <ExternalLink href={model.url} className="underline-offset-2 hover:underline">
              {model.name}
            </ExternalLink>
          </h3>
        </div>
        {model.intelligence_index !== null && (
          <p className="shrink-0 text-right text-primary">
            <span className="block text-2xl leading-none font-bold tabular-nums">
              {Math.round(model.intelligence_index)}
            </span>
            <span className="text-[0.6875rem] text-muted-foreground">zekâ endeksi</span>
          </p>
        )}
      </div>
      {!compact && model.description && (
        <p lang="en" className="line-clamp-3 text-sm text-muted-foreground">
          {model.description}
        </p>
      )}
      <dl className="mt-auto space-y-0.5 text-xs text-muted-foreground">
        {price && (
          <div>
            <dt className="sr-only">Milyon token fiyatı</dt>
            <dd>{price}</dd>
          </div>
        )}
        {model.context_length !== null && (
          <div>
            <dt className="sr-only">Bağlam uzunluğu</dt>
            <dd>{formatCompact(model.context_length)} token bağlam</dd>
          </div>
        )}
        {!compact && model.input_modalities.length > 0 && (
          <div>
            <dt className="sr-only">Girdi ve çıktı</dt>
            <dd>
              {modalities(model.input_modalities)} → {modalities(model.output_modalities)}
            </dd>
          </div>
        )}
      </dl>
      {model.open_weight && (
        <Badge variant="secondary" className="rounded">
          Açık ağırlık
        </Badge>
      )}
    </li>
  )
}

export function NewModelGrid({ models, compact = false }: { models: AiModel[]; compact?: boolean }) {
  return (
    <ul className="news-grid">
      {models.map((model) => (
        <NewModelCard key={model.id} model={model} compact={compact} />
      ))}
    </ul>
  )
}

export function OpenModelGrid({ models }: { models: OpenModel[] }) {
  return (
    <ul className="news-grid">
      {models.map((model) => (
        <li key={model.id} className="min-w-0 overflow-hidden rounded-xl bg-secondary">
          <RemoteImage src={model.image_url} className="aspect-[1200/648] w-full rounded-none" />
          <div className="space-y-1 p-3">
            <h3 className="leading-snug font-semibold break-words">
              <ExternalLink href={model.url} className="underline-offset-2 hover:underline">
                {model.name}
              </ExternalLink>
            </h3>
            <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
              <span>{model.author}</span>
              <span className="flex items-center gap-1">
                <Download aria-hidden="true" className="size-3" />
                <span className="sr-only">İndirme: </span>
                {formatCompact(model.downloads)}
              </span>
              <span className="flex items-center gap-1">
                <Heart aria-hidden="true" className="size-3" />
                <span className="sr-only">Beğeni: </span>
                {formatCompact(model.likes)}
              </span>
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
