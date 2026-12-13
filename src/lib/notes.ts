const LATIN = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si']
const ENGLISH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Nombre en notación latina, como se muestra en la app: 60 → "Do4". */
export function noteName(midi: number): string {
  return LATIN[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)
}

/** Nombre en inglés, solo para exportar: 60 → "C4". */
export function noteNameEnglish(midi: number): string {
  return ENGLISH[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1)
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12)
}
