import { mkdtemp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const parent = '.tmp/engine-runs'
await mkdir(parent, { recursive: true })
const path = join(await mkdtemp(join(parent, 'routes-')), 'report')
console.log('Zielläufe →', path)
process.argv.splice(2, process.argv.length, 'dist', path, 'docs/engine/wege/aurora/routes.json')
await import('./routes.mjs')
