import { cn } from 'cn'
import { RATE_SYMBOLS } from '@/utils/rates'
import { toneStyle } from '@/utils/tones'
import { GoldBars } from './gold-bars'

/** Altın ve gümüş için külçe, dövizler için para birimi işareti. */
export function RateIcon({ code, className }: { code: string; className?: string }) {
  const size = 'flex size-8 shrink-0 items-center justify-center rounded-full'
  if (code === 'XAU' || code === 'XAG') {
    return (
      <span
        aria-hidden="true"
        className={cn(size, code === 'XAU' ? 'metal-gold' : 'metal-silver', className)}
      >
        <GoldBars className="size-4.5 fill-current/25" />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      style={toneStyle('green')}
      className={cn(size, 'tone-soft text-sm font-bold', className)}
    >
      {RATE_SYMBOLS[code] ?? code}
    </span>
  )
}
