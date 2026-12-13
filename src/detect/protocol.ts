export interface DetectParams {
  /** Umbral de inicio de nota (0–1). Más alto, menos notas falsas. */
  onsetThreshold: number
  /** Umbral para que una nota siga sonando (0–1). */
  frameThreshold: number
  /** Duración mínima de una nota, en cuadros del modelo (~11.6 ms cada uno). */
  minNoteFrames: number
  /** Rango posible del instrumento, en MIDI. Fuera de él se ignora. */
  minMidi?: number
  maxMidi?: number
}

/** Valores por defecto de Basic Pitch en Python (onset 0.5, frame 0.3, nota mínima ~128 ms). */
export const DEFAULT_PARAMS: DetectParams = { onsetThreshold: 0.5, frameThreshold: 0.3, minNoteFrames: 11 }

export interface DetectedNote {
  pitch: number
  start: number
  duration: number
  amplitude: number
}

/** Motor de cálculo. Para diagnóstico: ?motor=webgl|cpu|wasm y ?f16=1 en la URL. */
export interface EngineOptions {
  backend?: 'wasm' | 'webgl' | 'cpu'
  forceF16?: boolean
  /** URL base de la app, para encontrar los archivos .wasm. */
  baseUrl?: string
}

export type WorkerRequest =
  | { type: 'warmup'; modelUrl: string; engine?: EngineOptions }
  | { type: 'detect'; id: number; modelUrl: string; samples: Float32Array; params: DetectParams; engine?: EngineOptions }
  /** Recalcula las notas de la última detección con otros parámetros, sin volver a pasar el modelo. */
  | { type: 'renote'; id: number; params: DetectParams }

export type WorkerResponse =
  | { type: 'ready'; backend: string; loadMs: number }
  | { type: 'progress'; id: number; percent: number }
  | { type: 'result'; id: number; notes: DetectedNote[]; backend: string; inferenceMs: number }
  | { type: 'error'; id?: number; message: string }
