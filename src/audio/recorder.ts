import { getAudioContext } from './context'

/**
 * Pide el micrófono sin los filtros pensados para voz (cancelación de eco, supresión de ruido
 * y control de volumen automático), que deforman el sonido de un instrumento.
 */
export async function openMic(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Este navegador no deja usar el micrófono. Abre RiffDrop en Chrome, con https.')
  }
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
  })
}

function pickMimeType(): string | undefined {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
  return candidates.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t))
}

export interface RecordingResult {
  blob: Blob
  mimeType: string
  /** Segundos que duró la grabación, según el reloj de la página. */
  seconds: number
}

/** Graba el micrófono y mide el volumen para el medidor. */
export class Recorder {
  private recorder: MediaRecorder
  private chunks: Blob[] = []
  private analyser: AnalyserNode
  private source: MediaStreamAudioSourceNode
  private buf: Float32Array<ArrayBuffer>
  private startedAt = 0
  private stream: MediaStream
  readonly mimeType: string

  constructor(stream: MediaStream) {
    this.stream = stream
    const ctx = getAudioContext()
    this.source = ctx.createMediaStreamSource(stream)
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 1024
    this.source.connect(this.analyser)
    this.buf = new Float32Array(this.analyser.fftSize)
    const mimeType = pickMimeType()
    this.recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 128000 } : undefined)
    this.mimeType = this.recorder.mimeType || mimeType || 'audio/webm'
    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data)
    }
  }

  start(): void {
    this.chunks = []
    this.startedAt = performance.now()
    this.recorder.start()
  }

  /** Volumen actual de 0 a 1 (RMS con un poco de ganancia para que se vea). */
  level(): number {
    this.analyser.getFloatTimeDomainData(this.buf)
    let sum = 0
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i]
    return Math.min(1, Math.sqrt(sum / this.buf.length) * 4)
  }

  /** Forma de onda actual, para dibujarla. */
  waveform(): Float32Array {
    this.analyser.getFloatTimeDomainData(this.buf)
    return this.buf
  }

  stop(): Promise<RecordingResult> {
    return new Promise((resolve) => {
      this.recorder.onstop = () => {
        resolve({
          blob: new Blob(this.chunks, { type: this.mimeType }),
          mimeType: this.mimeType,
          seconds: (performance.now() - this.startedAt) / 1000,
        })
      }
      this.recorder.stop()
    })
  }

  /** Suelta el micrófono (se apaga el indicador del celular). */
  close(): void {
    if (this.recorder.state !== 'inactive') this.recorder.stop()
    this.source.disconnect()
    this.stream.getTracks().forEach((t) => t.stop())
  }
}
