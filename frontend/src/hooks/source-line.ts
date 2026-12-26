import { createContext } from 'react'

/** Kapalıysa kaynak satırı gizlenir; ulaşılamayan ve eskiyen kaynak uyarıları yine görünür. */
export const SourceLineContext = createContext(true)
