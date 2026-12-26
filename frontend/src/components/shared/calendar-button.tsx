import { CalendarPlus } from 'lucide-react'
import { downloadFile } from '@/utils/download'
import { toIcs, type CalendarEntry } from '@/utils/ics'

/** Kaydı takvim dosyası olarak indirir; açılınca telefonun ya da bilgisayarın takvimine eklenir. */
export function CalendarButton({ entry }: { entry: CalendarEntry }) {
  return (
    <button
      type="button"
      aria-label={`Takvime ekle: ${entry.title}`}
      title="Takvime ekle"
      onClick={() => downloadFile(`${entry.title}.ics`, 'text/calendar;charset=utf-8', toIcs(entry))}
      className="relative z-10 flex size-7 shrink-0 items-center justify-center self-center rounded-full text-muted-foreground hover:bg-accent hover:text-primary"
    >
      <CalendarPlus aria-hidden="true" className="size-4" />
    </button>
  )
}
