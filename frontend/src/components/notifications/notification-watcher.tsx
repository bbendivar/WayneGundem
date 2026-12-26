import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useEarthquakes, useEconomy, useFreeGames, useSports } from '@/hooks/queries'
import { readPermission } from '@/hooks/use-notification-permission'
import { useSettings } from '@/hooks/use-settings'
import { addSeen, giveawayId, noticesOf, readSeen } from '@/utils/notices'

const MINUTE = 60_000
const GIVEAWAYS_STARTED = 'oyun:'

/** Site bir sekmede açıkken seçilen olayları izler ve bildirir. */
function Watcher() {
  const { notify, team, alerts } = useSettings().settings
  const navigate = useNavigate()
  const [now, setNow] = useState(() => new Date())
  const sports = useSports({ enabled: notify.match && team !== null, inBackground: true }).data?.data
  const economy = useEconomy({ enabled: notify.rates && alerts.length > 0, pollMs: 5 * MINUTE }).data?.data
  const giveaways = useFreeGames({ enabled: notify.giveaways, pollMs: 15 * MINUTE }).data?.data.items
  const quakes = useEarthquakes({ enabled: notify.quakes, pollMs: 2 * MINUTE }).data?.data.items

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (giveaways && !readSeen(localStorage).includes(GIVEAWAYS_STARTED)) {
      // İlk çalışmada zaten açık olan kampanyalar "yeni" sayılmaz.
      addSeen(localStorage, [GIVEAWAYS_STARTED, ...giveaways.map(giveawayId)])
    }
    const seen = readSeen(localStorage)
    const notices = noticesOf({ notify, team, alerts, sports, economy, giveaways, quakes }, now).filter(
      ({ id }) => !seen.includes(id),
    )
    if (notices.length === 0) return
    addSeen(localStorage, notices.map(({ id }) => id))
    for (const { id, title, body, path } of notices) {
      const notification = new Notification(title, { body, tag: id, icon: '/icon-192.png', lang: 'tr' })
      notification.onclick = () => {
        window.focus()
        void navigate(path)
        notification.close()
      }
    }
  }, [now, notify, team, alerts, sports, economy, giveaways, quakes, navigate])
  return null
}

export function NotificationWatcher() {
  const { enabled } = useSettings().settings.notify
  return enabled && readPermission() === 'granted' ? <Watcher /> : null
}
