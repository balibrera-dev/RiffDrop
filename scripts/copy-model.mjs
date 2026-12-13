// Copia el modelo de Basic Pitch (Apache-2.0) desde node_modules a public/, para servirlo junto a la app.
import { cpSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(root, 'node_modules/@spotify/basic-pitch/model')
const to = join(root, 'public/models/basic-pitch')
mkdirSync(to, { recursive: true })
cpSync(from, to, { recursive: true })
console.log('Modelo de Basic Pitch copiado a public/models/basic-pitch')
