import { getAudioContext } from './context'

export interface BeatInfo {
  /** Tiempo dentro del compás, desde 0. */
  beat: number
  /** true mientras suena la cuenta atrás. */
  countIn: boolean
  /** Compases de cuenta atrás que faltan, contando el actual (solo en la cuenta atrás). */
  barsLeft: number
}

export interface MetronomeOptions {
  bpm: number
  beatsPerBar: number
  /** Compases de cuenta atrás antes de onCountInEnd. 0 = sin cuenta atrás. */
  countInBars: number
  /** Si suena el clic después de la cuenta atrás. Si no, solo se ve el pulso. */
  clickAfterCountIn: boolean
  onBeat?: (info: BeatInfo) => void
  /** Se llama justo cuando empieza el primer tiempo después de la cuenta atrás. */
  onCountInEnd?: (audioTime: number) => void
}

const LOOKAHEAD_S = 0.12
const TICK_MS = 25

/**
 * Metrónomo con programación anticipada sobre el reloj de Web Audio:
 * los clics se agendan con antelación, así no se atrasan aunque la pantalla esté ocupada.
 */
export class MetronomeEngine {
  private timer: number | null = null
  private uiTimers = new Set<number>()
  private nextTime = 0
  private index = 0
  private opts: MetronomeOptions | null = null
  /** Tiempo de audio en que termina la cuenta atrás. */
  startTime = 0

  get running(): boolean {
    return this.timer !== null
  }

  start(opts: MetronomeOptions): number {
    this.stop()
    const ctx = getAudioContext()
    this.opts = opts
    this.index = 0
    this.nextTime = ctx.currentTime + 0.1
    this.startTime = this.nextTime + opts.countInBars * opts.beatsPerBar * (60 / opts.bpm)
    if (opts.countInBars === 0 && opts.onCountInEnd) {
      const cb = opts.onCountInEnd, t = this.startTime
      this.atAudioTime(t, () => cb(t))
    }
    this.schedule()
    this.timer = window.setInterval(() => this.schedule(), TICK_MS)
    return this.startTime
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
    this.uiTimers.forEach((id) => window.clearTimeout(id))
    this.uiTimers.clear()
    this.opts = null
  }

  private schedule(): void {
    const opts = this.opts
    if (!opts) return
    const ctx = getAudioContext()
    const spb = 60 / opts.bpm
    const countInBeats = opts.countInBars * opts.beatsPerBar
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_S) {
      const i = this.index
      const beat = i % opts.beatsPerBar
      const countIn = i < countInBeats
      const t = this.nextTime
      if (countIn || opts.clickAfterCountIn) click(ctx, t, beat === 0)
      const barsLeft = countIn ? opts.countInBars - Math.floor(i / opts.beatsPerBar) : 0
      this.atAudioTime(t, () => opts.onBeat?.({ beat, countIn, barsLeft }))
      if (i === countInBeats && countInBeats > 0 && opts.onCountInEnd) {
        const cb = opts.onCountInEnd
        this.atAudioTime(t, () => cb(t))
      }
      this.index++
      this.nextTime += spb
    }
  }

  /** Avisa a la interfaz cuando el reloj de audio llega a t. */
  private atAudioTime(t: number, fn: () => void): void {
    const ctx = getAudioContext()
    const delay = Math.max(0, (t - ctx.currentTime) * 1000)
    const id = window.setTimeout(() => {
      this.uiTimers.delete(id)
      fn()
    }, delay)
    this.uiTimers.add(id)
  }
}

function click(ctx: AudioContext, t: number, accent: boolean): void {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.frequency.value = accent ? 1500 : 1000
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(accent ? 0.6 : 0.4, t + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + 0.07)
}

/** Tap tempo: promedio de los últimos toques que estén a menos de 2.5 s entre sí. Rango 40–240. */
export function createTapTempo() {
  let taps: number[] = []
  return (now = performance.now()): number | null => {
    const last = taps[taps.length - 1]
    if (last !== undefined && now - last > 2500) taps = []
    taps = [...taps, now].slice(-5)
    if (taps.length < 2) return null
    const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1)
    return clampBpm(60000 / avg)
  }
}

export function clampBpm(bpm: number): number {
  return Math.max(40, Math.min(240, Math.round(bpm)))
}
