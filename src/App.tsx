import { useState } from 'react'
import { useSettings } from './lib/settings'
import { CatalogScreen } from './screens/CatalogScreen'
import { RecordScreen } from './screens/RecordScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { IconButton } from './ui/Button'
import { TabBar, type Tab } from './ui/TabBar'

type View = Tab | 'ajustes'

const TITLES: Record<View, string> = { grabar: 'Grabar', catalogo: 'Catálogo', ajustes: 'Ajustes' }

export default function App() {
  const [view, setView] = useState<View>('grabar')
  const [lastTab, setLastTab] = useState<Tab>('grabar')
  const [settings, updateSettings] = useSettings()

  const goTab = (t: Tab) => {
    setLastTab(t)
    setView(t)
  }

  return (
    <div className="app">
      <header className="app-bar">
        {view === 'ajustes'
          ? <IconButton icon="volver" label="Volver" className="bare" onClick={() => setView(lastTab)} />
          : <img src={`${import.meta.env.BASE_URL}icons/mark-512.png`} alt="" className="app-mark" width={32} height={32} />}
        <h1 className="title">{TITLES[view]}</h1>
        {view !== 'ajustes'
          ? <IconButton icon="ajustes" label="Ajustes" className="bare" onClick={() => setView('ajustes')} />
          : <span className="app-bar-spacer" />}
      </header>
      <main className="app-main">
        {/* Grabar se mantiene montado para no cortar una grabación al cambiar de pestaña. */}
        <div hidden={view !== 'grabar'}><RecordScreen settings={settings} onSettings={updateSettings} /></div>
        {view === 'catalogo' ? <CatalogScreen /> : null}
        {view === 'ajustes' ? <SettingsScreen settings={settings} onChange={updateSettings} /> : null}
      </main>
      {view !== 'ajustes' ? <TabBar active={view} onChange={goTab} /> : null}
    </div>
  )
}
