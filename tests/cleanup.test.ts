import { cleanNotes } from '../src/lib/cleanup.ts'
let i = 0
const n = (pitch: number, start: number, duration: number, velocity = 100) => ({ id: String(i++), pitch, start, duration, velocity })
const show = (ns: any[]) => ns.map((x) => `${x.pitch}@${x.start.toFixed(2)}+${x.duration.toFixed(2)}`).join(' ')
const check = (name: string, got: any[], want: string) => { const s = show(got); console.log(s === want ? 'ok  ' : 'FAIL', name, s === want ? '' : `\n  got  ${s}\n  want ${want}`) }

check('une nota cortada', cleanNotes([n(60, 0, 0.3), n(60, 0.33, 0.3, 90)], { monophonic: false }), '60@0.00+0.63')
check('ataque nuevo no se une', cleanNotes([n(60, 0, 0.3, 60), n(60, 0.32, 0.3, 110)], { monophonic: false }), '60@0.00+0.30 60@0.32+0.30')
check('quita octava', cleanNotes([n(60, 0, 0.5), n(72, 0.01, 0.4, 70)], { monophonic: false }), '60@0.00+0.50')
check('acorde se queda', cleanNotes([n(60, 0, 0.5), n(64, 0, 0.5), n(67, 0, 0.5)], { monophonic: false }), '60@0.00+0.50 64@0.00+0.50 67@0.00+0.50')
check('mono: el más fuerte', cleanNotes([n(60, 0, 0.5, 80), n(64, 0.02, 0.5, 100)], { monophonic: true }), '64@0.02+0.50')
check('mono: recorta encimadas', cleanNotes([n(60, 0, 0.6), n(62, 0.5, 0.5)], { monophonic: true }), '60@0.00+0.50 62@0.50+0.50')
check('quita ruido suave', cleanNotes([n(60, 0, 0.5, 100), n(50, 0.6, 0.3, 10)], { monophonic: false }), '60@0.00+0.50')
check('rango del instrumento', cleanNotes([n(40, 0, 0.5), n(90, 0.6, 0.5)], { monophonic: false, range: [36, 84] }), '40@0.00+0.50')
check('voz: absorbe deslizamiento', cleanNotes([n(60, 0, 0.4), n(61, 0.4, 0.08), n(60, 0.48, 0.4)], { monophonic: true, absorbGlides: true }), '60@0.00+0.88')
check('voz: nota corta lejana se queda', cleanNotes([n(60, 0, 0.4), n(64, 0.4, 0.1)], { monophonic: true, absorbGlides: true }), '60@0.00+0.40 64@0.40+0.10')
