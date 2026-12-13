import { useEffect, useMemo, useRef, useState } from 'react'
import { playNotes, type Playback } from '../audio/synth'
import { notesToMidi } from '../lib/midi'
import { noteName } from '../lib/notes'
import type { Note } from '../lib/types'
import { Button } from '../ui/Button'
import { NotesPreview } from '../ui/NotesPreview'

export interface Take {
  blob: Blob
  mimeType: string
  seconds: number
  notes: Note[]
  bpm: number
  beatsPerBar: number
  source: 'mic' | 'file'
  stats: { decodeMs: number; inferenceMs: number; modelLoadMs: number | null; backend: string }
}

/**
 * Resultado de la fase 1: lo que sacó Basic Pitch y cuánto tardó.
 * Guardar en el catálogo llega en la fase 4; aquí solo se escucha, se mira y se descarga el .mid.
 */
export function ResultView({ take, onAgain }: { take: Take; onAgain: () => void }) {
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
    `Notas: ${take.notes.length}`,
    `Audio: ${take.seconds.toFixed(1)} s (${take.source === 'mic' ? 'micrófono' : 'archivo'}, ${take.mimeType})`,
    `Preparar audio: ${stats.decodeMs} ms`,
    `Detección: ${stats.inferenceMs} ms (${(stats.inferenceMs / 1000 / Math.max(0.1, take.seconds)).toFixed(2)} s por segundo de audio)`,
    stats.modelLoadMs != null ? `Carga del modelo: ${stats.modelLoadMs} ms` : null,
    `Motor: ${stats.backend === 'webgl' ? 'GPU (WebGL)' : stats.backend}`,
    `Navegador: ${navigator.userAgent}`,
  ].filter(Boolean).join('\n')

  const downloadMidi = () => {
    const bytes = notesToMidi(take.notes, take.bpm, take.beatsPerBar, 'Riff')
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `riff-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.mid`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="screen result">
      <header className="result-head">
        <h2 className="title-sm">{take.notes.length === 0 ? 'No se detectaron notas' : `${take.notes.length} notas detectadas`}</h2>
        <span className="caption-muted">
          Detección en {(stats.inferenceMs / 1000).toFixed(1)} s · {take.seconds.toFixed(1)} s de audio
        </span>
      </header>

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
