import { Midi } from '@tonejs/midi'
import type { Note } from './types'

/** Genera un .mid de una pista a partir de las notas. */
export function notesToMidi(notes: Note[], bpm: number, beatsPerBar: number, name = 'RiffDrop'): Uint8Array {
  const midi = new Midi()
  midi.header.setTempo(bpm)
  midi.header.timeSignatures.push({ ticks: 0, timeSignature: [beatsPerBar, 4] })
  midi.header.name = name
  const track = midi.addTrack()
  track.name = name
  track.instrument.number = 0 // Piano acústico
  for (const n of notes) {
    track.addNote({ midi: n.pitch, time: n.start, duration: n.duration, velocity: n.velocity / 127 })
  }
  return midi.toArray()
}
