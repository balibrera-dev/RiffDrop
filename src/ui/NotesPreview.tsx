import { isBlackKey, noteName } from '../lib/notes'
import type { Note } from '../lib/types'

/** Vista rápida de las notas en forma de piano roll (solo lectura). El editor llega en la fase 3. */
export function NotesPreview({ notes, seconds, bpm, beatsPerBar }:
  { notes: Note[]; seconds: number; bpm: number; beatsPerBar: number }) {
  if (notes.length === 0) return null
  const lo = Math.min(...notes.map((n) => n.pitch)) - 1
  const hi = Math.max(...notes.map((n) => n.pitch)) + 1
  const rows = hi - lo + 1
  const rowH = rows > 24 ? 10 : 16
  const keyW = 40
  const end = Math.max(seconds, ...notes.map((n) => n.start + n.duration))
  const pxPerSec = 90
  const width = keyW + Math.max(280, end * pxPerSec + 8)
  const height = rows * rowH
  const y = (p: number) => (hi - p) * rowH
  const spb = 60 / bpm
  const beatLines = []
  for (let i = 0, t = 0; t <= end; i++, t = i * spb) {
    beatLines.push(
      <line key={i} x1={keyW + t * pxPerSec} x2={keyW + t * pxPerSec} y1={0} y2={height}
        stroke={i % beatsPerBar === 0 ? 'var(--ink-muted)' : 'var(--line)'} strokeWidth={1} />,
    )
  }
  return (
    <div className="preview-scroll">
      <svg width={width} height={height} role="img" aria-label={`${notes.length} notas detectadas`}>
        {Array.from({ length: rows }, (_, i) => {
          const p = hi - i
          return (
            <g key={p}>
              <rect x={0} y={i * rowH} width={width} height={rowH} fill={isBlackKey(p) ? 'var(--roll-black-key)' : 'var(--surface)'} />
              <rect x={0} y={i * rowH} width={keyW} height={rowH} fill={isBlackKey(p) ? 'var(--roll-black-key)' : 'var(--surface-raised)'} />
              {rowH >= 14 || p % 12 === 0
                ? <text x={4} y={i * rowH + rowH - 4} fontSize={10} fontFamily="var(--font-mono)"
                    fill={isBlackKey(p) ? 'var(--ink-muted)' : 'var(--ink)'}>{noteName(p)}</text>
                : null}
            </g>
          )
        })}
        {beatLines}
        {notes.map((n) => (
          <rect key={n.id} x={keyW + n.start * pxPerSec} y={y(n.pitch) + 2} rx={3}
            width={Math.max(4, n.duration * pxPerSec)} height={rowH - 4} fill="var(--amber)" />
        ))}
      </svg>
    </div>
  )
}
