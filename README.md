# RiffDrop

Graba un riff, saca las notas y guárdalo como MIDI. App web para el celular (Android y Chrome primero) que funciona en el propio dispositivo: el audio no sale de tu teléfono.

- Plan del proyecto: fases, alcance y visión a futuro (Claude Doc del proyecto).
- Sistema de diseño: tokens, componentes, íconos y logo (artefacto del proyecto). Los tokens viven en `src/styles/tokens.css` y los componentes en `src/ui/`.

## Estado

**Fase 1 · Grabar y detectar.** Metrónomo (probar, tap tempo, compás, cuenta atrás), grabación con el micrófono y detección de notas con [Basic Pitch](https://github.com/spotify/basic-pitch-ts) dentro del navegador. El resultado muestra las notas, el audio original, un diagnóstico de tiempos y permite descargar el `.mid`.

Siguientes fases: 2 · escuchar y ver (Tone.js, pentagrama), 3 · editor piano roll, 4 · catálogo (IndexedDB, respaldo .zip), 5 · app instalable y sin internet.

## Desarrollo

Requiere Node 22 o más nuevo.

```sh
npm install
npm run dev       # http://localhost:5173 (y en la red local, para abrirlo en el celular)
npm run build     # compila en dist/
npm run lint
```

El modelo de Basic Pitch y el motor WebAssembly de TensorFlow.js se copian de `node_modules` a `public/` antes de `dev` y `build` (`scripts/copy-model.mjs`). Para diagnosticar el motor: `?motor=webgl`, `?motor=cpu` o `?f16=1` en la URL.

El micrófono solo funciona con `https` o en `localhost`. Para probar en el celular, lo más simple es la URL de Cloudflare (abajo).

## Publicación en Cloudflare Workers

La v1 es solo archivos estáticos (`wrangler.jsonc`). Para publicar desde GitHub con Workers Builds:

1. En Cloudflare, **Workers & Pages › Create application › GitHub**, y elegir este repositorio.
2. Nombre del proyecto: `riffdrop` (tiene que coincidir con `name` en `wrangler.jsonc`).
3. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
4. Guardar y publicar. Cada push a `main` publica en `riffdrop.<tu-subdominio>.workers.dev`.
5. Opcional: en **Settings › Builds**, activar las builds de ramas para tener una URL de vista previa por cada PR.

## Estructura

```
src/
  audio/      metrónomo (reloj de Web Audio), micrófono y grabación, conversión a 22 050 Hz
  detect/     Basic Pitch en un Web Worker (TensorFlow.js con WebAssembly)
  lib/        tipos de datos (Riff, Note), nombres de notas, exportar .mid, ajustes
  screens/    Grabar, resultado, Catálogo, Ajustes
  ui/         componentes del sistema de diseño
  styles/     tokens, componentes y pantallas
docs/legal/   borradores de términos, privacidad y licencias (pendientes de revisión)
```

## Licencias

Basic Pitch (código y modelo) es de Spotify, licencia Apache-2.0. Las demás librerías están en `docs/legal/legal-licencias.md`.
