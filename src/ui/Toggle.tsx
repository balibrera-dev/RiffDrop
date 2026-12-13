import { cx } from './cx'

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      onClick={() => onChange(!checked)} className={cx('rd-toggle', checked && 'rd-toggle-on')}>
      <span className="rd-toggle-knob" />
    </button>
  )
}
