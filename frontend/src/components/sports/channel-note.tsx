import { ExternalLink } from '@/components/shared/external-link'
import type { Fixture } from '@/utils/sports'

/** Kanal bilgisinin lig düzeyinde olduğunu söyler; yayıncı gösterilmiyorsa yer kaplamaz. */
export function ChannelNote({ matches }: { matches: Fixture[] }) {
  if (!matches.some(({ league }) => league.broadcasters.length > 0)) return null
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      Kanal, ligin Türkiye’deki yayıncısıdır; her maç yayımlanmayabilir. Maçın kesin kanalı:{' '}
      <ExternalLink href="https://www.sporekrani.com/" className="text-primary underline underline-offset-2">
        Spor Ekranı
      </ExternalLink>
    </p>
  )
}
