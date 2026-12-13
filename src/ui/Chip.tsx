import type { ReactNode } from 'react'
import { cx } from './cx'

export function Chip({ variant = 'filter', selected, onClick, children }:
  { variant?: 'filter' | 'tag'; selected?: boolean; onClick?: () => void; children?: ReactNode }) {
  if (variant === 'tag') return <span className="rd-tag">{children}</span>
  return (
    <button type="button" aria-pressed={!!selected} onClick={onClick} className={cx('rd-chip', selected && 'rd-chip-on')}>
      {children}
    </button>
  )
}
