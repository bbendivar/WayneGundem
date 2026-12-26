import { useState } from 'react'
import { MagnitudeSlider } from '@/components/quakes/magnitude-slider'
import { SwitchRow } from '@/components/shared/switch-row'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useNotificationPermission, type Permission } from '@/hooks/use-notification-permission'
import { useSettings, type NotifySettings } from '@/hooks/use-settings'

const PROBLEMS: Partial<Record<Permission, string>> = {
  denied: 'Tarayıcı bu site için bildirimleri engelliyor. Adres çubuğundaki site ayarlarından izin verin.',
  unsupported: 'Bu tarayıcı bildirimleri desteklemiyor.',
  insecure: 'Tarayıcılar bildirime yalnızca GÜNDEM’in çalıştığı bilgisayarda izin verir; telefonda açılamaz.',
}
const MINUTES = [10, 15, 30, 60, 120]

export function NotificationSettings() {
  const { settings, update } = useSettings()
  const { notify, team, alerts } = settings
  const { permission, request } = useNotificationPermission()
  const [isDenied, setIsDenied] = useState(false)
  const set = (changes: Partial<NotifySettings>) => update({ notify: { ...notify, ...changes } })
  const problem = PROBLEMS[permission] ?? (isDenied ? 'Bildirim izni verilmedi.' : undefined)
  const isOn = notify.enabled && permission === 'granted'

  const toggle = async (enabled: boolean) => {
    const isAllowed = !enabled || (await request()) === 'granted'
    setIsDenied(!isAllowed)
    if (isAllowed) set({ enabled })
  }

  return (
    <div className="space-y-4">
      <SwitchRow
        label="Bildirimler"
        description="GÜNDEM bir tarayıcı sekmesinde açık olmalı; sekme arkada kalabilir."
        checked={isOn}
        onChange={(enabled) => void toggle(enabled)}
      />
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      {isOn && (
        <div className="space-y-4 border-l-2 pl-4">
          <SwitchRow
            label="Takımımın maçı"
            description={team ?? 'Takım seçili değil; ana sayfadaki “Takımım” bölümünden seçin.'}
            checked={notify.match}
            onChange={(match) => set({ match })}
          />
          {notify.match && (
            <label className="flex items-center justify-between gap-3 text-sm">
              Maçtan ne kadar önce
              <NativeSelect value={notify.minutes} onChange={(event) => set({ minutes: Number(event.target.value) })}>
                {MINUTES.map((minutes) => (
                  <NativeSelectOption key={minutes} value={minutes}>
                    {minutes} dakika
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          )}
          <SwitchRow
            label="Kur alarmları"
            description={
              alerts.length > 0
                ? `${alerts.length} alarm kurulu.`
                : 'Alarm kurulu değil; ana sayfadaki döviz bölümünün ayarından kurun.'
            }
            checked={notify.rates}
            onChange={(rates) => set({ rates })}
          />
          <SwitchRow
            label="Yeni ücretsiz oyunlar"
            checked={notify.giveaways}
            onChange={(giveaways) => set({ giveaways })}
          />
          <SwitchRow
            label="Depremler"
            description="AFAD kaydı birkaç dakika sonra düşer; erken uyarı değildir."
            checked={notify.quakes}
            onChange={(quakes) => set({ quakes })}
          />
          {notify.quakes && (
            <MagnitudeSlider
              label="Bildirilecek en küçük deprem"
              max={7}
              value={notify.quakeMagnitude}
              onChange={(quakeMagnitude) => set({ quakeMagnitude })}
            />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => new Notification('GÜNDEM', { body: 'Bildirimler çalışıyor.', icon: '/icon-192.png' })}
          >
            Deneme bildirimi gönder
          </Button>
        </div>
      )}
    </div>
  )
}
