import { getAudioContext } from './context'

/** Frecuencia de muestreo que espera Basic Pitch. */
export const MODEL_SAMPLE_RATE = 22050

/** Decodifica el audio grabado (o un archivo) y lo pasa a mono, 22 050 Hz. */
export async function toModelAudio(blob: Blob): Promise<{ samples: Float32Array; seconds: number }> {
  const data = await blob.arrayBuffer()
  const decoded = await getAudioContext().decodeAudioData(data)
  const length = Math.max(1, Math.ceil(decoded.duration * MODEL_SAMPLE_RATE))
  const offline = new OfflineAudioContext(1, length, MODEL_SAMPLE_RATE)
  const src = offline.createBufferSource()
  src.buffer = decoded
  src.connect(offline.destination)
  src.start()
  const rendered = await offline.startRendering()
  return { samples: rendered.getChannelData(0), seconds: decoded.duration }
}
