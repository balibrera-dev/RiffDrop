import { useEffect, useMemo, useRef, useState } from 'react'
import { MetronomeEngine, clampBpm, createTapTempo } from '../audio/metronome'
import type { Settings } from '../lib/settings'
import { Button } from './Button'
import { BeatDots } from './BeatDots'
import { Toggle } from './Toggle'

const METERS = [2, 3, 4]
const COUNT_INS = [0, 1, 2]

/** Tarjeta del metrónomo (patrones.md › Metrónomo). Controlada: los valores viven en Ajustes. */
export function Metronome({ settings, onChange, disabled }:
  { settings: Settings; onChange: (patch: Partial<Settings>) => void; disabled?: boolean }) {
  const { metronomeOn, bpm, beatsPerBar, countInBars } = settings
  const engine = useMemo(() => new MetronomeEngine(), [])
  const [playing, setPlaying] = useState(false)
  const [beat, setBeat] = useState(-1)
  const tap = useRef(createTapTempo())

  const sounding = playing && !disabled

  useEffect(() => {
    if (!sounding) return
    engine.start({ bpm, beatsPerBar, countInBars: 0, clickAfterCountIn: true, onBeat: (b) => setBeat(b.beat) })
    return () => engine.stop()
  }, [sounding, bpm, beatsPerBar, engine])

  const cycle = (list: number[], value: number) => list[(list.indexOf(value) + 1) % list.length]

  return (
    <section className="rd-metro rd-metro-full" aria-label="Metrónomo">
      <div className="metro-head">
        <span className="metro-title">Metrónomo</span>
        <Toggle label="Metrónomo" checked={metronomeOn} onChange={(on) => onChange({ metronomeOn: on })} />
      </div>
      <div className={metronomeOn ? 'metro-body' : 'metro-body metro-off'}>
        <div className="rd-metro-tempo">
          <button type="button" className="rd-step" aria-label="Bajar tempo" disabled={disabled}
            onClick={() => onChange({ bpm: clampBpm(bpm - 1) })}>−</button>
          <div className="rd-metro-bpm">
            <span className="rd-tempo-num">{bpm}</span>
            <span className="rd-tempo-unit">BPM</span>
          </div>
          <button type="button" className="rd-step" aria-label="Subir tempo" disabled={disabled}
            onClick={() => onChange({ bpm: clampBpm(bpm + 1) })}>+</button>
        </div>
        <div className="metro-boxes">
          <button type="button" className="metro-box" disabled={disabled}
            onClick={() => onChange({ beatsPerBar: cycle(METERS, beatsPerBar) })}>
            <span className="metro-box-label">Compás</span>
            <span className="metro-box-value">{beatsPerBar}/4</span>
          </button>
          <button type="button" className="metro-box" disabled={disabled}
            onClick={() => onChange({ countInBars: cycle(COUNT_INS, countInBars) })}>
            <span className="metro-box-label">Cuenta atrás</span>
            <span className="metro-box-value">
              {countInBars === 0 ? <span className="metro-box-word">No</span> : <>{countInBars}<span className="metro-box-word"> {countInBars === 1 ? 'compás' : 'compases'}</span></>}
            </span>
          </button>
        </div>
        <div className="rd-metro-actions">
          <Button icon={sounding ? 'detener' : 'reproducir'} disabled={disabled} onClick={() => setPlaying(!sounding)}>
            {sounding ? 'Detener' : 'Probar'}
          </Button>
          <Button icon="tap" disabled={disabled} aria-label="Tap tempo: toca al ritmo"
            onClick={() => {
              const next = tap.current()
              if (next) onChange({ bpm: next })
            }}>
            Tap tempo
          </Button>
        </div>
        <BeatDots beats={beatsPerBar} active={sounding ? beat : -1} />
      </div>
    </section>
  )
}
