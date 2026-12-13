/// <reference lib="webworker" />
import './workerShim'
import * as tf from '@tensorflow/tfjs'
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm'
import { BasicPitch, noteFramesToTime, outputToNotesPoly } from '@spotify/basic-pitch'
import type { DetectParams, EngineOptions, DetectedNote, WorkerRequest, WorkerResponse } from './protocol'

declare const self: DedicatedWorkerGlobalScope

let model: BasicPitch | null = null
let backend = ''
// Salida del modelo de la última grabación, para recalcular notas al cambiar de instrumento.
let last: { frames: number[][]; onsets: number[][] } | null = null

function post(msg: WorkerResponse, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer)
}

async function ensureModel(modelUrl: string, engine: EngineOptions = {}): Promise<BasicPitch> {
  if (model) return model
  const t0 = performance.now()
  if (engine.forceF16) tf.env().set('WEBGL_FORCE_F16_TEXTURES', true)
  setWasmPaths(new URL('tfjs-wasm/', engine.baseUrl ?? self.location.origin + '/').href)
  // WebAssembly por defecto: da el mismo resultado en cualquier celular. La GPU (WebGL) es más
  // rápida en algunos, pero en otros calcula con poca precisión y saca notas equivocadas.
  for (const name of engine.backend ? [engine.backend] : ['wasm', 'webgl', 'cpu']) {
    try {
      if (await tf.setBackend(name)) break
    } catch {
      // probar el siguiente
    }
  }
  await tf.ready()
  backend = tf.getBackend()
  const bp = new BasicPitch(tf.loadGraphModel(modelUrl))
  await bp.model
  model = bp
  post({ type: 'ready', backend, loadMs: Math.round(performance.now() - t0) })
  return bp
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data
  try {
    if (msg.type === 'warmup') {
      await ensureModel(msg.modelUrl, msg.engine)
      return
    }
    if (msg.type === 'renote') {
      if (!last) throw new Error('No hay una grabación para recalcular.')
      const t0 = performance.now()
      post({ type: 'result', id: msg.id, notes: toNotes(last.frames, last.onsets, msg.params), backend, inferenceMs: Math.round(performance.now() - t0) })
      return
    }
    const bp = await ensureModel(msg.modelUrl, msg.engine)
    const t0 = performance.now()
    const frames: number[][] = []
    const onsets: number[][] = []
    await bp.evaluateModel(
      msg.samples,
      (f, o) => {
        frames.push(...f)
        onsets.push(...o)
      },
      (p) => post({ type: 'progress', id: msg.id, percent: p }),
    )
    last = { frames, onsets }
    const notes = toNotes(frames, onsets, msg.params)
    post({ type: 'result', id: msg.id, notes, backend, inferenceMs: Math.round(performance.now() - t0) })
  } catch (err) {
    post({ type: 'error', id: msg.type === 'detect' ? msg.id : undefined, message: err instanceof Error ? err.message : String(err) })
  }
}

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12)

function toNotes(frames: number[][], onsets: number[][], p: DetectParams): DetectedNote[] {
  // outputToNotesPoly modifica las matrices al aplicar el rango: se le pasan copias.
  // El rango usa índices truncados: +1.5 y +0.5 dejan fuera justo lo que queda fuera de [minMidi, maxMidi].
  const f = frames.map((r) => r.slice())
  const o = onsets.map((r) => r.slice())
  const events = noteFramesToTime(outputToNotesPoly(
    f, o, p.onsetThreshold, p.frameThreshold, p.minNoteFrames, true,
    p.maxMidi != null ? midiToHz(p.maxMidi + 1.5) : null,
    p.minMidi != null ? midiToHz(p.minMidi + 0.5) : null,
  ))
  return events
    .map((n) => ({ pitch: n.pitchMidi, start: n.startTimeSeconds, duration: n.durationSeconds, amplitude: n.amplitude }))
    .sort((a, b) => a.start - b.start || a.pitch - b.pitch)
}
