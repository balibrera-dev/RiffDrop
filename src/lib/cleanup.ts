import type { Note } from './types'

export interface CleanupOptions {
  /** Deja una sola nota sonando a la vez (riffs de melodía). */
  monophonic: boolean
  /** Notas más suaves que esta fracción de la más fuerte se descartan. */
  minRelativeVelocity?: number
  /** Dos pedazos de la misma nota separados por menos de esto (s) se unen. */
  mergeGap?: number
  /** Duración mínima de una nota al final (s). */
  minDuration?: number
}

const HARMONIC_SEMITONES = [12, 19, 24, 28, 31]

const end = (n: Note) => n.start + n.duration

function overlap(a: Note, b: Note): number {
  return Math.max(0, Math.min(end(a), end(b)) - Math.max(a.start, b.start))
}

/**
 * Limpia lo que devuelve Basic Pitch para un riff tocado en piano:
 * 1. quita notas muy suaves (ruido, resonancias),
 * 2. une la misma nota cortada en dos pedazos,
 * 3. quita armónicos (octava, quinta sobre la octava…) que suenan junto a una nota más fuerte,
 * 4. en modo una nota a la vez, deja la más fuerte en cada ataque y recorta las que se encimen.
 */
export function cleanNotes(input: Note[], opts: CleanupOptions): Note[] {
  const { monophonic, minRelativeVelocity = 0.2, mergeGap = 0.08, minDuration = 0.06 } = opts
  if (input.length === 0) return []
  const maxVel = Math.max(...input.map((n) => n.velocity))
  let notes = input
    .filter((n) => n.velocity >= maxVel * minRelativeVelocity)
    .map((n) => ({ ...n }))
    .sort((a, b) => a.start - b.start)

  // 2. Unir pedazos de la misma nota. Si el segundo pedazo es claramente más fuerte, es un ataque nuevo.
  const merged: Note[] = []
  for (const n of notes) {
    const prev = [...merged].reverse().find((m) => m.pitch === n.pitch)
    if (prev && n.start - end(prev) <= mergeGap && n.velocity <= prev.velocity * 1.15) {
      prev.duration = Math.max(end(prev), end(n)) - prev.start
      prev.velocity = Math.max(prev.velocity, n.velocity)
    } else {
      merged.push(n)
    }
  }
  notes = merged

  // 3. Quitar armónicos: una nota que suena casi a la vez que otra más fuerte, una octava (u otro armónico) abajo.
  notes = notes.filter((h) => !notes.some((f) =>
    f !== h &&
    HARMONIC_SEMITONES.includes(h.pitch - f.pitch) &&
    overlap(f, h) >= 0.5 * h.duration &&
    f.velocity >= h.velocity * 0.6))

  if (monophonic) {
    // 4a. Ataques casi simultáneos (< 50 ms): queda el más fuerte.
    const kept: Note[] = []
    for (const n of notes) {
      const last = kept[kept.length - 1]
      if (last && n.start - last.start < 0.05) {
        if (n.velocity > last.velocity) kept[kept.length - 1] = n
      } else {
        kept.push(n)
      }
    }
    // 4b. Cada nota termina donde empieza la siguiente.
    for (let i = 0; i < kept.length - 1; i++) {
      if (end(kept[i]) > kept[i + 1].start) kept[i].duration = kept[i + 1].start - kept[i].start
    }
    notes = kept
  }

  return notes.filter((n) => n.duration >= minDuration)
}
