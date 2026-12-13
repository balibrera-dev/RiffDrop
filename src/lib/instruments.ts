import type { DetectParams } from '../detect/protocol'
import type { CleanupOptions } from './cleanup'

/**
 * Perfiles por instrumento. Basic Pitch es el mismo modelo para todos; lo que cambia es
 * el rango de notas posible, la sensibilidad y la limpieza posterior.
 * Rangos en números MIDI (60 = Do4), limitados a lo que detecta Basic Pitch (21–108).
 */
export type Family = 'Teclas' | 'Cuerdas pulsadas' | 'Cuerdas frotadas' | 'Vientos madera' | 'Metales' | 'Voz' | 'Percusión afinada' | 'Otros'

/** Cómo suena: decide sensibilidad y limpieza. */
type Attack = 'percutido' | 'pulsado' | 'sostenido' | 'voz'

export interface Instrument {
  id: string
  name: string
  family: Family
  low: number
  high: number
  /** Puede tocar varias notas a la vez. Si no, siempre se limpia como una nota a la vez. */
  polyphonic: boolean
  attack: Attack
}

const I = (id: string, name: string, family: Family, low: number, high: number, polyphonic: boolean, attack: Attack): Instrument =>
  ({ id, name, family, low: Math.max(21, low), high: Math.min(108, high), polyphonic, attack })

export const INSTRUMENTS: Instrument[] = [
  I('piano', 'Piano', 'Teclas', 21, 108, true, 'percutido'),
  I('piano-electrico', 'Piano eléctrico', 'Teclas', 28, 103, true, 'percutido'),
  I('sintetizador', 'Sintetizador', 'Teclas', 24, 108, true, 'sostenido'),
  I('organo', 'Órgano', 'Teclas', 24, 96, true, 'sostenido'),
  I('acordeon', 'Acordeón', 'Teclas', 41, 93, true, 'sostenido'),
  I('melodica', 'Melódica', 'Teclas', 53, 89, true, 'sostenido'),

  I('guitarra-acustica', 'Guitarra acústica', 'Cuerdas pulsadas', 40, 88, true, 'pulsado'),
  I('guitarra-clasica', 'Guitarra clásica', 'Cuerdas pulsadas', 40, 83, true, 'pulsado'),
  I('guitarra-electrica', 'Guitarra eléctrica', 'Cuerdas pulsadas', 40, 88, true, 'pulsado'),
  I('bajo', 'Bajo eléctrico', 'Cuerdas pulsadas', 28, 67, false, 'pulsado'),
  I('ukelele', 'Ukelele', 'Cuerdas pulsadas', 60, 81, true, 'pulsado'),
  I('mandolina', 'Mandolina', 'Cuerdas pulsadas', 55, 88, true, 'pulsado'),
  I('banjo', 'Banjo', 'Cuerdas pulsadas', 48, 81, true, 'pulsado'),
  I('charango', 'Charango', 'Cuerdas pulsadas', 64, 88, true, 'pulsado'),
  I('cuatro', 'Cuatro', 'Cuerdas pulsadas', 59, 81, true, 'pulsado'),
  I('arpa', 'Arpa', 'Cuerdas pulsadas', 24, 103, true, 'pulsado'),

  I('violin', 'Violín', 'Cuerdas frotadas', 55, 100, false, 'sostenido'),
  I('viola', 'Viola', 'Cuerdas frotadas', 48, 88, false, 'sostenido'),
  I('violonchelo', 'Violonchelo', 'Cuerdas frotadas', 36, 76, false, 'sostenido'),
  I('contrabajo', 'Contrabajo', 'Cuerdas frotadas', 28, 67, false, 'sostenido'),

  I('flauta', 'Flauta traversa', 'Vientos madera', 60, 96, false, 'sostenido'),
  I('flautin', 'Flautín', 'Vientos madera', 74, 108, false, 'sostenido'),
  I('flauta-dulce', 'Flauta dulce', 'Vientos madera', 60, 98, false, 'sostenido'),
  I('clarinete', 'Clarinete', 'Vientos madera', 50, 94, false, 'sostenido'),
  I('oboe', 'Oboe', 'Vientos madera', 58, 91, false, 'sostenido'),
  I('fagot', 'Fagot', 'Vientos madera', 34, 75, false, 'sostenido'),
  I('saxofon', 'Saxofón', 'Vientos madera', 44, 81, false, 'sostenido'),
  I('armonica', 'Armónica', 'Vientos madera', 48, 96, true, 'sostenido'),

  I('trompeta', 'Trompeta', 'Metales', 52, 84, false, 'sostenido'),
  I('trombon', 'Trombón', 'Metales', 40, 72, false, 'voz'),
  I('corno', 'Corno francés', 'Metales', 34, 77, false, 'sostenido'),
  I('tuba', 'Tuba', 'Metales', 26, 58, false, 'sostenido'),

  I('voz', 'Voz', 'Voz', 36, 84, false, 'voz'),
  I('silbido', 'Silbido', 'Voz', 69, 108, false, 'voz'),
  I('tarareo', 'Tarareo', 'Voz', 36, 79, false, 'voz'),

  I('marimba', 'Marimba', 'Percusión afinada', 45, 96, true, 'percutido'),
  I('xilofono', 'Xilófono', 'Percusión afinada', 65, 108, true, 'percutido'),
  I('vibrafono', 'Vibráfono', 'Percusión afinada', 53, 89, true, 'percutido'),
  I('glockenspiel', 'Glockenspiel', 'Percusión afinada', 79, 108, true, 'percutido'),
  I('kalimba', 'Kalimba', 'Percusión afinada', 60, 88, true, 'percutido'),
  I('steelpan', 'Steelpan', 'Percusión afinada', 52, 89, true, 'percutido'),

  I('otro', 'Otro', 'Otros', 21, 108, true, 'pulsado'),
]

export const FAMILIES: Family[] = ['Teclas', 'Cuerdas pulsadas', 'Cuerdas frotadas', 'Vientos madera', 'Metales', 'Voz', 'Percusión afinada', 'Otros']

export function getInstrument(id: string | undefined): Instrument {
  return INSTRUMENTS.find((i) => i.id === id) ?? INSTRUMENTS[0]
}

const FRAMES_PER_SECOND = 86.13

/** Sensibilidad de Basic Pitch para este instrumento. */
export function detectParamsFor(inst: Instrument): DetectParams {
  // Los instrumentos sostenidos y la voz tienen ataques suaves: se baja el umbral de inicio.
  const soft = inst.attack === 'sostenido' || inst.attack === 'voz'
  const minNoteMs = inst.attack === 'voz' ? 120 : soft ? 100 : 80
  return {
    onsetThreshold: soft ? 0.4 : 0.5,
    frameThreshold: 0.3,
    minNoteFrames: Math.round((minNoteMs / 1000) * FRAMES_PER_SECOND),
    minMidi: inst.low,
    maxMidi: inst.high,
  }
}

/** Limpieza para este instrumento. `monophonic` es la preferencia de la persona para instrumentos que pueden hacer acordes. */
export function cleanupFor(inst: Instrument, monophonic: boolean): CleanupOptions {
  return {
    monophonic: inst.polyphonic ? monophonic : true,
    mergeGap: inst.attack === 'percutido' || inst.attack === 'pulsado' ? 0.08 : 0.12,
    absorbGlides: inst.attack === 'voz' || inst.family === 'Cuerdas frotadas',
    range: [inst.low, inst.high],
  }
}
