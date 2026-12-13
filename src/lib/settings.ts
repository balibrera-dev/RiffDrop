import { useCallback, useState } from 'react'

export interface Settings {
  metronomeOn: boolean
  bpm: number
  beatsPerBar: number
  countInBars: number
  /** Clic audible durante la grabación (mejor con audífonos). Si no, solo se ve el pulso. */
  clickWhileRecording: boolean
  /** Limpieza para riffs de una nota a la vez (deja una sola nota sonando). */
  monophonic: boolean
  /** Instrumento elegido (id de lib/instruments). */
  instrument: string
}

export const DEFAULT_SETTINGS: Settings = {
  metronomeOn: true,
  bpm: 80,
  beatsPerBar: 4,
  countInBars: 1,
  clickWhileRecording: false,
  monophonic: true,
  instrument: 'piano',
}

const KEY = 'riffdrop.settings.v1'

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(load)
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // sin espacio o modo privado: se usa en memoria
      }
      return next
    })
  }, [])
  return [settings, update]
}
