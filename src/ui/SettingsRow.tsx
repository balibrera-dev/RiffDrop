import type { ReactNode } from 'react'
import { Icon } from './Icon'

export function SettingsRow({ label, hint, value, onClick, children }:
  { label: string; hint?: string; value?: string; onClick?: () => void; children?: ReactNode }) {
  return (
    <div className="rd-row">
      <span className="rd-row-text">
        <span className="rd-row-label">{label}</span>
        {hint ? <span className="rd-row-hint">{hint}</span> : null}
      </span>
      {value != null
        ? <button type="button" className="rd-row-value" onClick={onClick}>{value}<Icon name="siguiente" size={16} /></button>
        : children}
    </div>
  )
}
