import { mkdir, mkdtemp } from 'node:fs/promises'

// The frozen reference is read-only. Each normal check writes into a fresh
// private directory. Serve an existing production build on a random local port.
const base = '.tmp/extract/qa'
await mkdir(base, { recursive: true })
const dist = process.argv[2] ?? 'dist'
const output = await mkdtemp(base + '/check-')
console.log('Vergleich', dist, '→', output)
process.argv.splice(2, process.argv.length, 'probe', output, dist)
for (const test of ['scenes', 'actions', 'drag', 'motion', 'results', 'resources']) {
  console.log(test)
  await import('./' + test + '.mjs')
}
console.log('Auswertung vollständig in', output)
