import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAudioContext } from '../audio/context'
import { MetronomeEngine } from '../audio/metronome'
import { Recorder, openMic } from '../audio/recorder'
import { toModelAudio } from '../audio/resample'
import { detectNotes, warmUpDetector } from '../detect/detect'
import { detectParamsFor, getInstrument } from '../lib/instruments'
import type { Settings } from '../lib/settings'
import type { Note } from '../lib/types'
import { BeatDots } from '../ui/BeatDots'
import { InstrumentRow, InstrumentSheet } from '../ui/InstrumentPicker'
import { Metronome } from '../ui/Metronome'
import { RecordButton } from '../ui/RecordButton'
import { Waveform } from '../ui/Waveform'
import { ResultView, type Take } from './ResultView'

type Phase =
  | { kind: 'idle' }
  | { kind: 'countin'; barsLeft: number; beat: number }
  | { kind: 'recording'; beat: number }
  | { kind: 'processing'; step: 'decode' | 'detect'; percent: number }
  | { kind: 'result'; take: Take }
  | { kind: 'error'; message: string }

const MAX_SECONDS = 120

export function RecordScreen({ settings, onSettings }:
  { settings: Settings; onSettings: (patch: Partial<Settings>) => void }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [elapsed, setElapsed] = useState(0)
  const [picking, setPicking] = useState(false)
  const engine = useMemo(() => new MetronomeEngine(), [])
  const recorder = useRef<Recorder | null>(null)
  const [liveRec, setLiveRec] = useState<Recorder | null>(null)
  const startedAt = useRef(0)
  const wakeLock = useRef<WakeLockSentinel | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const stopRef = useRef<() => void>(() => {})

  useEffect(() => {
    warmUpDetector()
    return () => {
      engine.stop()
      recorder.current?.close()
    }
  }, [engine])

  // Contador de tiempo y tope de duración.
  useEffect(() => {
    if (phase.kind !== 'recording') return
    const id = window.setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000
      setElapsed(s)
      if (s >= MAX_SECONDS) stopRef.current()
    }, 100)
    return () => window.clearInterval(id)
  }, [phase.kind])

  const process = useCallback(async (blob: Blob, mimeType: string, settingsAtTake: Settings, source: Take['source']) => {
    try {
      setPhase({ kind: 'processing', step: 'decode', percent: 0 })
      const t0 = performance.now()
      const { samples, seconds } = await toModelAudio(blob)
      const decodeMs = Math.round(performance.now() - t0)
      setPhase({ kind: 'processing', step: 'detect', percent: 0 })
      const inst = getInstrument(settingsAtTake.instrument)
      const result = await detectNotes(samples, (p) => setPhase({ kind: 'processing', step: 'detect', percent: p }), detectParamsFor(inst))
      const notes: Note[] = result.notes
      setPhase({
        kind: 'result',
        take: {
          blob, mimeType, seconds, notes, source, instrument: inst.id,
          bpm: settingsAtTake.bpm,
          beatsPerBar: settingsAtTake.beatsPerBar,
          stats: { decodeMs, inferenceMs: result.inferenceMs, modelLoadMs: result.modelLoadMs, backend: result.backend },
        },
      })
    } catch (err) {
      setPhase({ kind: 'error', message: describeError(err) })
    }
  }, [])

  const stop = useCallback(async () => {
    engine.stop()
    void wakeLock.current?.release().catch(() => {})
    wakeLock.current = null
    const rec = recorder.current
    recorder.current = null
    setLiveRec(null)
    if (!rec) {
      setPhase({ kind: 'idle' })
      return
    }
    const wasRecording = startedAt.current > 0
    const result = wasRecording ? await rec.stop() : null
    rec.close()
    startedAt.current = 0
    if (!result) {
      setPhase({ kind: 'idle' })
      return
    }
    void process(result.blob, result.mimeType, settings, 'mic')
  }, [engine, process, settings])
  useEffect(() => {
    stopRef.current = () => void stop()
  }, [stop])

  const start = useCallback(async () => {
    getAudioContext() // desbloquea el audio con este toque
    try {
      const stream = await openMic()
      const rec = new Recorder(stream)
      recorder.current = rec
      setLiveRec(rec)
      startedAt.current = 0
      setElapsed(0)
      try {
        wakeLock.current = await navigator.wakeLock?.request('screen')
      } catch {
        // la pantalla puede apagarse; no es grave
      }
      const begin = () => {
        rec.start()
        startedAt.current = performance.now()
        setPhase({ kind: 'recording', beat: 0 })
      }
      if (!settings.metronomeOn) {
        begin()
        return
      }
      const countIn = settings.countInBars
      if (countIn > 0) setPhase({ kind: 'countin', barsLeft: countIn, beat: -1 })
      engine.start({
        bpm: settings.bpm,
        beatsPerBar: settings.beatsPerBar,
        countInBars: countIn,
        clickAfterCountIn: settings.clickWhileRecording,
        onCountInEnd: begin,
        onBeat: (b) => {
          if (b.countIn) setPhase({ kind: 'countin', barsLeft: b.barsLeft, beat: b.beat })
          else setPhase((p) => (p.kind === 'recording' ? { kind: 'recording', beat: b.beat } : p))
        },
      })
    } catch (err) {
      recorder.current?.close()
      recorder.current = null
      setLiveRec(null)
      setPhase({ kind: 'error', message: describeError(err) })
    }
  }, [engine, settings])

  const onFile = (file: File | undefined) => {
    if (!file) return
    getAudioContext()
    void process(file, file.type || 'audio', settings, 'file')
  }

  if (phase.kind === 'result') {
    return <ResultView take={phase.take} monophonic={settings.monophonic}
      onMonophonic={(on) => onSettings({ monophonic: on })}
      onTakeChange={(take) => setPhase({ kind: 'result', take })}
      onInstrument={(id) => onSettings({ instrument: id })}
      onAgain={() => setPhase({ kind: 'idle' })} />
  }

  const busy = phase.kind === 'countin' || phase.kind === 'recording'
  return (
    <div className="screen record">
      {phase.kind === 'idle' || phase.kind === 'error' ? (
        <>
          <InstrumentRow value={settings.instrument} onOpen={() => setPicking(true)} />
          <Metronome settings={settings} onChange={onSettings} />
          {picking ? <InstrumentSheet value={settings.instrument} onClose={() => setPicking(false)}
            onPick={(id) => onSettings({ instrument: id })} /> : null}
          {phase.kind === 'error' ? <p className="notice" role="alert">{phase.message}</p> : null}
          <div className="record-center">
            <RecordButton onClick={() => void start()} />
            <p className="hint">Graba cerca del instrumento y en silencio. Una nota a la vez da el mejor resultado.</p>
            <button type="button" className="link-btn" onClick={() => fileInput.current?.click()}>
              Probar con un archivo de audio
            </button>
            <input ref={fileInput} type="file" accept="audio/*" hidden
              onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
          </div>
        </>
      ) : null}

      {busy ? (
        <div className="record-live">
          {phase.kind === 'countin' ? (
            <>
              <span className="caption-muted">Cuenta atrás</span>
              <span className="timer" aria-live="polite">{phase.beat < 0 ? '…' : settings.beatsPerBar - phase.beat}</span>
              <BeatDots beats={settings.beatsPerBar} active={phase.beat} />
              <p className="hint">Empieza a tocar en el primer tiempo después de la cuenta.</p>
            </>
          ) : (
            <>
              <span className="rec-badge"><span className="rec-dot" />Grabando</span>
              <span className="timer">{formatTime(elapsed)}</span>
              {settings.metronomeOn ? <BeatDots beats={settings.beatsPerBar} active={phase.beat} /> : null}
              {liveRec ? <Waveform recorder={liveRec} /> : null}
            </>
          )}
          <div className="record-center">
            <RecordButton recording onClick={() => void stop()} caption={phase.kind === 'countin' ? 'Cancelar' : 'Detener'} />
          </div>
        </div>
      ) : null}

      {phase.kind === 'processing' ? (
        <div className="record-live" aria-live="polite">
          <span className="title-sm">{phase.step === 'decode' ? 'Preparando el audio' : 'Sacando las notas'}</span>
          <div className="progress"><div className="progress-fill" style={{ transform: `scaleX(${phase.step === 'decode' ? 0.02 : Math.max(0.02, phase.percent)})` }} /></div>
          <span className="caption-muted">Todo se procesa en tu celular. El audio no sale de aquí.</span>
        </div>
      ) : null}
    </div>
  )
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  const tenth = Math.floor((s * 10) % 10)
  return `${m}:${String(sec).padStart(2, '0')}.${tenth}`
}

function describeError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError') return 'RiffDrop no tiene permiso para usar el micrófono. Actívalo en los permisos del sitio en Chrome y vuelve a intentarlo.'
    if (err.name === 'NotFoundError') return 'No se encontró un micrófono en este dispositivo.'
    if (err.name === 'EncodingError') return 'No se pudo leer ese audio. Prueba con otro archivo o graba de nuevo.'
  }
  return err instanceof Error ? err.message : String(err)
}
