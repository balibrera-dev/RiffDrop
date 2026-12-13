import type { ReactElement } from 'react'

export type IconName =
  | 'grabar' | 'detener' | 'reproducir' | 'pausa' | 'deshacer' | 'rehacer' | 'ajustes' | 'catalogo'
  | 'buscar' | 'respaldo' | 'importar' | 'volver' | 'siguiente' | 'metronomo' | 'tap' | 'etiqueta'

type Part = ['circle' | 'rect' | 'path', Record<string, string | number>]

// Trazos de 24 px, línea 1.75 (sistema de diseño › Assets › Icons).
const PATHS: Record<IconName, Part[]> = {
  grabar: [['circle', { cx: 12, cy: 12, r: 8 }], ['circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor' }]],
  detener: [['rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor' }]],
  reproducir: [['path', { d: 'M8 5v14l11-7z', fill: 'currentColor' }]],
  pausa: [['path', { d: 'M9 5v14M15 5v14' }]],
  deshacer: [['path', { d: 'M9 14 4 9l5-5' }], ['path', { d: 'M4 9h11a5 5 0 0 1 0 10h-3' }]],
  rehacer: [['path', { d: 'm15 14 5-5-5-5' }], ['path', { d: 'M20 9H9a5 5 0 0 0 0 10h3' }]],
  ajustes: [['path', { d: 'M4 7h10M18 7h2M4 17h4M12 17h8' }], ['circle', { cx: 16, cy: 7, r: 2 }], ['circle', { cx: 10, cy: 17, r: 2 }]],
  catalogo: [['path', { d: 'M9 18V6l10-2v12' }], ['circle', { cx: 7, cy: 18, r: 2 }], ['circle', { cx: 17, cy: 16, r: 2 }]],
  buscar: [['circle', { cx: 11, cy: 11, r: 6 }], ['path', { d: 'm20 20-4.5-4.5' }]],
  respaldo: [['path', { d: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14' }]],
  importar: [['path', { d: 'M12 15V4m0 0L8 8m4-4 4 4M5 20h14' }]],
  volver: [['path', { d: 'm15 18-6-6 6-6' }]],
  siguiente: [['path', { d: 'm9 6 6 6-6 6' }]],
  metronomo: [['path', { d: 'M9 3h6l4 18H5z' }], ['path', { d: 'm12 15 5-9' }], ['path', { d: 'M7 16h10' }]],
  tap: [['circle', { cx: 12, cy: 12, r: 3 }], ['path', { d: 'M5.6 5.6a9 9 0 0 1 12.8 0M8.5 8.5a4.9 4.9 0 0 1 7 0' }], ['path', { d: 'M12 15v6' }]],
  etiqueta: [['path', { d: 'M3 12V4h8l10 10-8 8z' }], ['circle', { cx: 7.5, cy: 7.5, r: 1.25 }]],
}

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {PATHS[name].map(([Tag, attrs], i) => <Tag key={i} {...attrs} />)}
    </svg>
  )
}
