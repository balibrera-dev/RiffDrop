import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

export interface RecordButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  recording?: boolean
  /** Texto bajo el botón; por defecto "Grabar" o "Detener". */
  caption?: string
}

export function RecordButton({ recording = false, caption, className, ...rest }: RecordButtonProps) {
  const label = recording ? 'Detener' : 'Grabar'
  return (
    <div className="rd-rec-wrap">
      <button type="button" {...rest} aria-label={label} aria-pressed={recording}
        className={cx('rd-rec', recording && 'rd-rec-on', className)}>
        <span className={recording ? 'rd-rec-stop' : 'rd-rec-dot'} />
      </button>
      <span className="rd-rec-label">{caption ?? label}</span>
    </div>
  )
}
