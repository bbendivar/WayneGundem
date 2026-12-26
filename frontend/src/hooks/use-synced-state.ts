import { useState } from 'react'

/** Yerel olarak düzenlenen, dışarıdaki değer (ör. URL) değişince ona dönen durum. */
export function useSyncedState(value: string) {
  const [text, setText] = useState(value)
  const [previous, setPrevious] = useState(value)
  if (previous !== value) {
    setPrevious(value)
    setText(value)
  }
  return [text, setText] as const
}
