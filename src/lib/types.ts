/**
 * Modelo de datos de la v1. Las notas son la fuente de verdad; el .mid se genera al exportar.
 * Pensado para la v2: id UUID y fechas para sincronizar sin choques.
 */
export interface Note {
  id: string
  /** Número MIDI (60 = Do4). */
  pitch: number
  /** Inicio en segundos desde el comienzo de la grabación. */
  start: number
  /** Duración en segundos. */
  duration: number
  /** Intensidad MIDI, 1–127. */
  velocity: number
}

export interface Riff {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  bpm: number
  /** Tiempos por compás (4 = 4/4). */
  beatsPerBar: number
  key?: string
  /** Instrumento con que se grabó (id de lib/instruments). */
  instrument?: string
  tags: string[]
  notes: Note[]
  /** Audio original, para compararlo al editar. Nunca sale del celular en la v1. */
  audio?: Blob
}
