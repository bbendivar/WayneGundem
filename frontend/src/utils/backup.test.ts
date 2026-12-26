import { beforeEach, expect, it } from 'vitest'
import { createBackup, readBackup, restoreBackup } from './backup'

beforeEach(() => localStorage.clear())

it('yedek yalnızca uygulamanın kayıtlarını alır ve aynen geri yükler', () => {
  localStorage.setItem('gundem-tercihler', '{"team":"Galatasaray"}')
  localStorage.setItem('baska-uygulama', 'gizli')
  const text = JSON.stringify(createBackup(localStorage))
  expect(text).not.toContain('gizli')

  localStorage.setItem('gundem-tercihler', '{}')
  localStorage.setItem('gundem-tema', 'dark')
  restoreBackup(readBackup(text)!, localStorage)
  expect(localStorage.getItem('gundem-tercihler')).toBe('{"team":"Galatasaray"}')
  expect(localStorage.getItem('gundem-tema')).toBeNull()
  expect(localStorage.getItem('baska-uygulama')).toBe('gizli')
})

it('yabancı ya da bozuk dosyayı reddeder', () => {
  expect(readBackup('{')).toBeNull()
  expect(readBackup('{"app":"baska","version":1,"data":{}}')).toBeNull()
  const foreign = readBackup('{"app":"gundem","version":1,"data":{"kotu":"x"}}')!
  restoreBackup(foreign, localStorage)
  expect(localStorage.getItem('kotu')).toBeNull()
})
