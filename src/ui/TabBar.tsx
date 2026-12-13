import { cx } from './cx'
import { Icon } from './Icon'

export type Tab = 'grabar' | 'catalogo'

export function TabBar({ active, onChange }: { active: Tab; onChange: (id: Tab) => void }) {
  const tab = (id: Tab, label: string) => (
    <button type="button" key={id} aria-current={active === id ? 'page' : undefined}
      onClick={() => onChange(id)} className={cx('rd-tab', active === id && 'rd-tab-on')}>
      <Icon name={id} />{label}
    </button>
  )
  return <nav className="rd-tabbar" aria-label="Secciones">{tab('grabar', 'Grabar')}{tab('catalogo', 'Catálogo')}</nav>
}
