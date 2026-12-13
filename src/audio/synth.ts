import { getAudioContext } from './context'
import type { Note } from '../lib/types'

export interface Playback {
  stop: () => void
  /** Se resuelve cuando termina de sonar o se detiene. */
  done: Promise<void>
}

/**
 * Toca las notas con un sonido sencillo parecido a un piano (varios armónicos que se apagan).
 * Es provisional: en la fase 2 se cambia por muestras de piano con Tone.js.
 */
export function playNotes(notes: Note[]): Playback {
  const ctx = getAudioContext()
  const out = ctx.createGain()
  out.gain.value = 0.25
  out.connect(ctx.destination)
  const t0 = ctx.currentTime + 0.08
  const oscs: OscillatorNode[] = []
  let end = t0
  for (const n of notes) {
    const f = 440 * 2 ** ((n.pitch - 69) / 12)
    const start = t0 + n.start
    const len = Math.max(0.12, n.duration)
    const vel = 0.4 + 0.6 * (n.velocity / 127)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(vel, start + 0.008)
    env.gain.exponentialRampToValueAtTime(vel * 0.35, start + 0.35)
    env.gain.setValueAtTime(vel * 0.35, start + len)
    env.gain.exponentialRampToValueAtTime(0.0001, start + len + 0.25)
    env.connect(out)
    for (const [h, a] of [[1, 1], [2, 0.4], [3, 0.15], [4, 0.08]] as const) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = f * h
      g.gain.value = a
      o.connect(g).connect(env)
      o.start(start)
      o.stop(start + len + 0.3)
      oscs.push(o)
    }
    end = Math.max(end, start + len + 0.3)
  }
  let timer = 0
  let resolveDone: () => void = () => {}
  const done = new Promise<void>((r) => {
    resolveDone = r
    timer = window.setTimeout(r, (end - ctx.currentTime) * 1000)
  })
  return {
    done,
    stop: () => {
      window.clearTimeout(timer)
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
      oscs.forEach((o) => { try { o.stop(ctx.currentTime + 0.1) } catch { /* ya paró */ } })
      setTimeout(() => out.disconnect(), 200)
      resolveDone()
    },
  }
}
