import type { Settings } from '../lib/settings'
import { SettingsRow } from '../ui/SettingsRow'
import { Toggle } from '../ui/Toggle'

export function SettingsScreen({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  return (
    <div className="screen settings">
      <section>
        <h3 className="group-title">Grabación</h3>
        <div className="group">
          <SettingsRow label="Clic mientras grabas" hint="Mejor con audífonos, para que el clic no se cuele en la grabación.">
            <Toggle label="Clic mientras grabas" checked={settings.clickWhileRecording}
              onChange={(on) => onChange({ clickWhileRecording: on })} />
          </SettingsRow>
        </div>
      </section>
      <section>
        <h3 className="group-title">Detección</h3>
        <div className="group">
          <SettingsRow label="Una nota a la vez" hint="Para instrumentos que pueden hacer acordes (piano, guitarra…): deja una sola nota sonando. Apágalo si tocas acordes.">
            <Toggle label="Una nota a la vez" checked={settings.monophonic}
              onChange={(on) => onChange({ monophonic: on })} />
          </SettingsRow>
        </div>
      </section>
      <section>
        <h3 className="group-title">Acerca de</h3>
        <div className="group">
          <SettingsRow label="Versión" hint="Fase 1: grabar y detectar">
            <span className="mono caption-muted">{__APP_VERSION__}</span>
          </SettingsRow>
          <SettingsRow label="Privacidad" hint="El audio y las notas se quedan en este celular. No hay cuentas ni nube." />
        </div>
      </section>
    </div>
  )
}
