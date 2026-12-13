import { useEffect, useMemo, useRef, useState } from 'react'
import { playNotes, type Playback } from '../audio/synth'
import { renoteLast } from '../detect/detect'
import { cleanNotes } from '../lib/cleanup'
import { cleanupFor, detectParamsFor, getInstrument } from '../lib/instruments'
import { notesToMidi } from '../lib/midi'
import { noteName } from '../lib/notes'
import type { Note } from '../lib/types'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { InstrumentRow, InstrumentSheet } from '../ui/InstrumentPicker'
import { NotesPreview } from '../ui/NotesPreview'

export interface Take {
  blob: Blob
  mimeType: string
  seconds: number
  /** Notas tal como salen de Basic Pitch, sin limpiar. */
  notes: Note[]
  bpm: number
  beatsPerBar: number
  source: 'mic' | 'file'
  instrument: string
  stats: { decodeMs: number; inferenceMs: number; modelLoadMs: number | null; backend: string }
}

/**
 * Resultado de la fase 1: lo que sacó Basic Pitch y cuánto tardó.
 * Guardar en el catálogo llega en la fase 4; aquí solo se escucha, se mira y se descarga el .mid.
 */
export function ResultView({ take: rawTake, monophonic, onMonophonic, onTakeChange, onInstrument, onAgain }: {
  take: Take
  monophonic: boolean
  onMonophonic: (on: boolean) => void
  onTakeChange: (take: Take) => void
  onInstrument: (id: string) => void
  onAgain: () => void
}) {
  const inst = getInstrument(rawTake.instrument)
  const notes = useMemo(() => cleanNotes(rawTake.notes, cleanupFor(inst, monophonic)), [rawTake.notes, inst, monophonic])
  const [picking, setPicking] = useState(false)
  const [renoting, setRenoting] = useState(false)

  const changeInstrument = async (id: string) => {
    onInstrument(id)
    setRenoting(true)
    try {
      const r = await renoteLast(detectParamsFor(getInstrument(id)))
      onTakeChange({ ...rawTake, instrument: id, notes: r.notes })
    } catch {
      // Sin la salida del modelo (p. ej. tras recargar) solo cambia la limpieza.
      onTakeChange({ ...rawTake, instrument: id })
    } finally {
      setRenoting(false)
    }
  }
  const take = useMemo(() => ({ ...rawTake, notes }), [rawTake, notes])
  const audioUrl = useMemo(() => URL.createObjectURL(take.blob), [take.blob])
  useEffect(() => () => URL.revokeObjectURL(audioUrl), [audioUrl])
  const [copied, setCopied] = useState(false)
  const [playing, setPlaying] = useState(false)
  const playback = useRef<Playback | null>(null)
  useEffect(() => () => playback.current?.stop(), [])

  const togglePlay = () => {
    if (playback.current) {
      playback.current.stop()
      return
    }
    const p = playNotes(take.notes)
    playback.current = p
    setPlaying(true)
    void p.done.then(() => {
      if (playback.current === p) playback.current = null
      setPlaying(false)
    })
  }
  const { stats } = take

  const diagnostics = [
    `Notas: ${take.notes.length} (${rawTake.notes.length} sin limpiar, ${inst.name}, ${!inst.polyphonic || monophonic ? 'una nota a la vez' : 'acordes'})`,
    `Audio: ${take.seconds.toFixed(1)} s (${take.source === 'mic' ? 'micrófono' : 'archivo'}, ${take.mimeType})`,
    `Preparar audio: ${stats.decodeMs} ms`,
    `Detección: ${stats.inferenceMs} ms (${(stats.inferenceMs / 1000 / Math.max(0.1, take.seconds)).toFixed(2)} s por segundo de audio)`,
    stats.modelLoadMs != null ? `Carga del modelo: ${stats.modelLoadMs} ms` : null,
    `Motor: ${stats.backend === 'webgl' ? 'GPU (WebGL)' : stats.backend === 'wasm' ? 'WebAssembly' : stats.backend}`,
    `Navegador: ${navigator.userAgent}`,
  ].filter(Boolean).join('\n')

  const downloadMidi = () => {
    const bytes = notesToMidi(take.notes, take.bpm, take.beatsPerBar, 'Riff')
    download(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }), `riff-${stamp()}.mid`)
  }
  const downloadAudio = () => {
    const ext = take.mimeType.includes('mp4') ? 'm4a' : take.mimeType.includes('ogg') ? 'ogg' : 'webm'
    download(new Blob([take.blob], { type: 'application/octet-stream' }), `riff-${stamp()}.${ext}`)
  }

  return (
    <div className="screen result">
      <header className="result-head">
        <h2 className="title-sm">{take.notes.length === 0 ? 'No se detectaron notas' : `${take.notes.length} notas detectadas`}</h2>
        <span className="caption-muted">
          Detección en {(stats.inferenceMs / 1000).toFixed(1)} s · {take.seconds.toFixed(1)} s de audio
        </span>
      </header>

      <InstrumentRow value={inst.id} onOpen={() => setPicking(true)} disabled={renoting} />
      {picking ? <InstrumentSheet value={inst.id} onClose={() => setPicking(false)} onPick={(id) => void changeInstrument(id)} /> : null}
      {inst.polyphonic ? (
        <div className="chips" role="group" aria-label="Tipo de riff">
          <Chip selected={monophonic} onClick={() => onMonophonic(true)}>Una nota a la vez</Chip>
          <Chip selected={!monophonic} onClick={() => onMonophonic(false)}>Acordes</Chip>
        </div>
      ) : null}

      {take.notes.length === 0 ? (
        <p className="notice">Prueba a grabar más cerca del piano, con más volumen o en un lugar más silencioso.</p>
      ) : (
        <>
          <NotesPreview notes={take.notes} seconds={take.seconds} bpm={take.bpm} beatsPerBar={take.beatsPerBar} />
          <Button icon={playing ? 'detener' : 'reproducir'} onClick={togglePlay}>
            {playing ? 'Detener' : 'Escuchar notas'}
          </Button>
        </>
      )}

      <section className="card">
        <span className="section-title">Audio original</span>
        <audio controls src={audioUrl} className="audio" />
        {take.source === 'mic' ? <Button icon="respaldo" onClick={downloadAudio}>Descargar audio</Button> : null}
      </section>

      {take.notes.length > 0 ? (
        <section className="card">
          <span className="section-title">Notas</span>
          <ol className="note-list">
            {take.notes.map((n) => (
              <li key={n.id}>
                <span className="note-pill">{noteName(n.pitch)}</span>
                <span className="mono caption-muted">{n.start.toFixed(2)} s · {Math.round(n.duration * 1000)} ms</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="card">
        <span className="section-title">Diagnóstico</span>
        <pre className="diag">{diagnostics}</pre>
        <Button icon="respaldo" onClick={() => {
          void navigator.clipboard?.writeText(diagnostics).then(() => setCopied(true))
        }}>{copied ? 'Copiado' : 'Copiar diagnóstico'}</Button>
      </section>

      <div className="result-actions">
        {take.notes.length > 0 ? <Button icon="respaldo" onClick={downloadMidi}>Descargar .mid</Button> : null}
        <Button variant="primary" icon="grabar" onClick={onAgain}>Grabar otro</Button>
      </div>
    </div>
  )
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function stamp(): string {
  return new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
}
