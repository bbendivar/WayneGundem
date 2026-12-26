import { useState } from 'react'

export type Permission = NotificationPermission | 'unsupported' | 'insecure'

export function readPermission(): Permission {
  // Tarayıcılar bildirimi yalnızca https ya da aynı bilgisayardaki adreslerde açar.
  if (!window.isSecureContext) return 'insecure'
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

export function useNotificationPermission() {
  const [permission, setPermission] = useState(readPermission)
  const request = async () => {
    if (permission !== 'default') return permission
    const next = await Notification.requestPermission()
    setPermission(next)
    return next
  }
  return { permission, request }
}
