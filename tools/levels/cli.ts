import { parseArgs } from 'node:util'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { profiles } from './layout'
import { canonical, bake, verify, inspect, release, selections } from './catalog'
import { documentAll, documentMap, metrics } from './reports'
import { search } from './search'

const {
  values,
  positionals: [cmd],
} = parseArgs({
  allowPositionals: true,
  options: {
    theme: { type: 'string' },
    id: { type: 'string' },
    slot: { type: 'string' },
    seed: { type: 'string' },
    budget: { type: 'string' },
    out: { type: 'string' },
    approved: { type: 'boolean' },
  },
})
const { id, theme, slot, out } = values
const selected = profiles.filter(
  (p) => (!id || p.id === id) && (!theme || p.theme === theme) && (!slot || p.slot === Number(slot))
)
if (!selected.length) throw Error('Thema, Platz oder Karten-ID unbekannt')
const dir = out ?? release
const lock = 'tools/levels/metrics.json'
if (cmd === 'generate') {
  const seed = Number(values.seed ?? 387291),
    budget = Number(values.budget ?? 64)
  if (
    !Number.isSafeInteger(seed) ||
    !Number.isSafeInteger(budget) ||
    budget < 1 ||
    seed < 0 ||
    seed + budget > 2 ** 32
  )
    throw Error('Seed oder Budget ungültig')
  search(selected, { dir: '.tmp/levels', seed, budget, approved: values.approved ? selections() : undefined })
} else if (cmd === 'analyze') {
  const catalog = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
  for (const p of selected) {
    const result = inspect(dir, p, catalog)
    documentMap(result)
    console.log(metrics(result))
  }
} else if (cmd === 'bake' || cmd === 'verify') {
  if (theme || slot || values.seed || values.budget)
    throw Error('Freigabe erfolgt über tools/levels/selection.json und optional --id')
  const result = cmd === 'bake' ? bake(dir, selections(), id) : verify(dir)
  const measured = canonical(result.map(metrics))
  if (cmd === 'verify' && readFileSync(lock, 'utf8') !== measured)
    throw Error('Kennzahlen weichen vom freigegebenen Stand ab')
  if (cmd === 'bake' && !out) {
    documentAll(result)
    writeFileSync(lock, measured)
  }
  console.table(result.map(metrics))
} else throw Error('Befehl unbekannt')
