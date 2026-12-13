import type { Note } from '../lib/types'
import { DEFAULT_PARAMS, type DetectParams, type EngineOptions, type WorkerRequest, type WorkerResponse } from './protocol'

const MODEL_URL = new URL(`${import.meta.env.BASE_URL}models/basic-pitch/model.json`, location.href).href

let worker: Worker | null = null
let nextId = 1
const query = new URLSearchParams(location.search)
const motor = query.get('motor')
const ENGINE: EngineOptions = {
  backend: motor === 'cpu' || motor === 'webgl' || motor === 'wasm' ? motor : undefined,
  forceF16: query.get('f16') === '1' || undefined,
  baseUrl: new URL(import.meta.env.BASE_URL, location.href).href,
}

let lastReady: { backend: string; loadMs: number } | null = null

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./basicPitch.worker.ts', import.meta.url), { type: 'module' })
    worker.addEventListener('message', (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === 'ready') lastReady = { backend: e.data.backend, loadMs: e.data.loadMs }
    })
  }
  return worker
}

/** Carga el modelo en segundo plano para que la primera detección no espere. */
export function warmUpDetector(): void {
  getWorker().postMessage({ type: 'warmup', modelUrl: MODEL_URL, engine: ENGINE } satisfies WorkerRequest)
}

export interface DetectionResult {
  notes: Note[]
  backend: string
  inferenceMs: number
  modelLoadMs: number | null
}

/** Detecta notas en audio mono a 22 050 Hz, dentro del celular. */
export function detectNotes(
  samples: Float32Array,
  onProgress?: (percent: number) => void,
  params: DetectParams = DEFAULT_PARAMS,
): Promise<DetectionResult> {
  const copy = samples.slice()
  return request((id) => ({ msg: { type: 'detect', id, modelUrl: MODEL_URL, samples: copy, params, engine: ENGINE }, transfer: [copy.buffer] }), onProgress)
}

/** Recalcula las notas de la última detección con otra sensibilidad (al cambiar de instrumento). Es casi instantáneo. */
export function renoteLast(params: DetectParams): Promise<DetectionResult> {
  return request((id) => ({ msg: { type: 'renote', id, params }, transfer: [] }))
}

function request(
  build: (id: number) => { msg: WorkerRequest; transfer: Transferable[] },
  onProgress?: (percent: number) => void,
): Promise<DetectionResult> {
  const w = getWorker()
  const id = nextId++
  return new Promise((resolve, reject) => {
    const onMessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data
      if ('id' in m && m.id !== id && m.type !== 'error') return
      if (m.type === 'progress') onProgress?.(m.percent)
      else if (m.type === 'result') {
        w.removeEventListener('message', onMessage)
        resolve({
          notes: m.notes.map((n) => ({
            id: crypto.randomUUID(),
            pitch: n.pitch,
            start: n.start,
            duration: n.duration,
            velocity: Math.max(1, Math.min(127, Math.round(n.amplitude * 127))),
          })),
          backend: m.backend,
          inferenceMs: m.inferenceMs,
          modelLoadMs: lastReady?.loadMs ?? null,
        })
      } else if (m.type === 'error' && (m.id === undefined || m.id === id)) {
        w.removeEventListener('message', onMessage)
        reject(new Error(m.message))
      }
    }
    w.addEventListener('message', onMessage)
    const { msg, transfer } = build(id)
    w.postMessage(msg, transfer)
  })
}
