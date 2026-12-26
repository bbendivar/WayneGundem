import { useSyncExternalStore } from 'react'

const TWO = '(min-width: 48rem)'
const THREE = '(min-width: 80rem)'

function subscribe(onChange: () => void) {
  const queries = [matchMedia(TWO), matchMedia(THREE)]
  for (const query of queries) query.addEventListener('change', onChange)
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange)
  }
}

const read = () => (matchMedia(THREE).matches ? 3 : matchMedia(TWO).matches ? 2 : 1)

/** Ana sayfanın sütun sayısı. */
export const useColumnCount = () => useSyncExternalStore(subscribe, read)
