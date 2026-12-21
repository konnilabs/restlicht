import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { bakeId } from '../../src/lightingBake'
import { levels } from '../../src/levels'
import type { CampaignLevel, Catalog } from '../../src/campaign'
import { bakeLevel } from './bake'

const catalog: Catalog = JSON.parse(readFileSync('public/levels/index.json', 'utf8'))
const maps = catalog.levels.map(({ file }): CampaignLevel => JSON.parse(readFileSync('public' + file, 'utf8')))
const check = process.argv.includes('--check')
if (!check) mkdirSync('public/lighting', { recursive: true })
let total = 0
for (const level of [...levels, ...maps]) {
  const file = 'public/lighting/' + bakeId(level) + '.rlp'
  const data = bakeLevel(level)
  total += data.length
  if (check) {
    if (!readFileSync(file).equals(data)) throw Error('Veraltete Lichtdaten: ' + file)
  } else writeFileSync(file, data)
}
console.log('[Licht] ' + (levels.length + maps.length) + ' Karten · ' + total + ' Byte')
