import { useEffect, useRef } from 'react'
import { FAMILIES, INSTRUMENTS, getInstrument } from '../lib/instruments'
import { Chip } from './Chip'
import { Icon } from './Icon'

/** Fila que muestra el instrumento elegido y abre la hoja para cambiarlo. */
export function InstrumentRow({ value, onOpen, disabled }: { value: string; onOpen: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="inst-row" onClick={onOpen} disabled={disabled}>
      <span className="inst-row-label">Instrumento</span>
      <span className="inst-row-value">{getInstrument(value).name}<Icon name="siguiente" size={16} /></span>
    </button>
  )
}

/** Hoja inferior con todos los instrumentos, agrupados por familia. */
export function InstrumentSheet({ value, onPick, onClose }: { value: string; onPick: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="sheet" aria-label="Elegir instrumento" onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 className="title-sm">¿Qué vas a tocar?</h2>
          <p className="caption-muted">Ajusta el rango de notas y la limpieza al instrumento.</p>
        </div>
        {FAMILIES.map((fam) => (
          <section key={fam} className="sheet-group">
            <h3 className="group-title">{fam}</h3>
            <div className="chips">
              {INSTRUMENTS.filter((i) => i.family === fam).map((i) => (
                <Chip key={i.id} selected={i.id === value} onClick={() => { onPick(i.id); dialog.current?.close() }}>{i.name}</Chip>
              ))}
            </div>
          </section>
        ))}
      </div>
    </dialog>
  )
}
