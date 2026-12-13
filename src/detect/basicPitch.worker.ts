/// <reference lib="webworker" />
import './workerShim'
import * as tf from '@tensorflow/tfjs'
import { BasicPitch, noteFramesToTime, outputToNotesPoly } from '@spotify/basic-pitch'
import type { WorkerRequest, WorkerResponse } from './protocol'

declare const self: DedicatedWorkerGlobalScope

let model: BasicPitch | null = null
let backend = ''

function post(msg: WorkerResponse, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer)
}

async function ensureModel(modelUrl: string): Promise<BasicPitch> {
  if (model) return model
  const t0 = performance.now()
  // WebGL (la GPU del celular) si se puede; si no, el procesador.
  for (const name of ['webgl', 'cpu']) {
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
      await ensureModel(msg.modelUrl)
      return
    }
    const bp = await ensureModel(msg.modelUrl)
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
    const { onsetThreshold, frameThreshold, minNoteFrames } = msg.params
    const events = noteFramesToTime(outputToNotesPoly(frames, onsets, onsetThreshold, frameThreshold, minNoteFrames))
    const notes = events
      .map((n) => ({ pitch: n.pitchMidi, start: n.startTimeSeconds, duration: n.durationSeconds, amplitude: n.amplitude }))
      .sort((a, b) => a.start - b.start || a.pitch - b.pitch)
    post({ type: 'result', id: msg.id, notes, backend, inferenceMs: Math.round(performance.now() - t0) })
  } catch (err) {
    post({ type: 'error', id: msg.type === 'detect' ? msg.id : undefined, message: err instanceof Error ? err.message : String(err) })
  }
}
