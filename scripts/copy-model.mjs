// Copia a public/ los archivos que la app sirve junto al código:
// el modelo de Basic Pitch (Apache-2.0) y el motor WebAssembly de TensorFlow.js (Apache-2.0).
import { cpSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nm = join(root, 'node_modules')

const model = join(root, 'public/models/basic-pitch')
mkdirSync(model, { recursive: true })
cpSync(join(nm, '@spotify/basic-pitch/model'), model, { recursive: true })

const wasm = join(root, 'public/tfjs-wasm')
mkdirSync(wasm, { recursive: true })
for (const f of ['tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm']) {
  cpSync(join(nm, '@tensorflow/tfjs-backend-wasm/dist', f), join(wasm, f))
}
console.log('Modelo de Basic Pitch y motor WebAssembly copiados a public/')
