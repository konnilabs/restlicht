import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
  linkSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { analyze } from './analyzer'
import { drive } from './drive'
import { freeAirportPassages, furnish, inventory, validateAssets } from './assets'
import { layout, profiles, schema, generator, widenAirport, type Profile } from './layout'
import type { CampaignLevel, Catalog, CatalogEntry, Instance } from '../../src/campaign'

export const digest = (raw: string) => createHash('sha256').update(raw).digest('hex')
export function canonical(value: unknown) {
  return (
    JSON.stringify(value, (_, v) => {
      if (typeof v === 'number') {
        if (!Number.isFinite(v)) throw Error('Ungültiger Zahlenwert im Export')
        return Number(v.toFixed(6))
      }
      return v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]])
          )
        : v
    }) + '\n'
  )
}
export function revision(l: CampaignLevel) {
  const {
    start,
    exit,
    walls,
    obstacles,
    lowCeilings,
    ceiling,
    width,
    depth,
    campaign: { trigger, portals },
  } = l
  // Deliberately exclude file digests, material slots, text and lighting.
  return digest(
    canonical({ width, depth, ceiling, start, exit, trigger, walls, portals, obstacles, lowCeilings })
  ).slice(0, 16)
}
function checkArchitecture(l: CampaignLevel, p: Profile) {
  const { campaign: c, walls } = l
  const fail = (rule: string) => {
    throw Error(p.id + ' / ' + rule)
  }
  if (
    c.schema !== schema ||
    c.generator !== generator ||
    l.id !== p.theme ||
    c.id !== p.id ||
    c.slot !== p.slot ||
    !Number.isSafeInteger(l.seed) ||
    c.title !== p.title ||
    !c.difficulty ||
    l.version !== 1 ||
    !Number.isFinite(l.start.yaw) ||
    l.width !== p.cols * p.cell ||
    l.depth !== p.rows * p.cell ||
    l.ceiling !== p.ceiling ||
    c.rooms.length !== p.cols * p.rows
  )
    fail('Profil oder Schema')
  if (c.revision !== revision(l)) fail('Layoutrevision')
  if (new Set(walls.map((w) => w.id)).size !== walls.length) fail('Wand-ID')
  // Reconstruct every seam independently. An omitted or spurious panel, even
  // one that leaves a successful reference route, must fail catalog validation.
  const sides = new Map<string, number[]>(),
    visited = new Set<string>()
  const key = (vertical: boolean, x: number, z: number) => [vertical, x, z].join('/')
  const put = (vertical: boolean, x: number, z: number, from: number, to: number) => {
    const k = key(vertical, x, z)
    const list = sides.get(k) ?? []
    list.push(from, to)
    sides.set(k, list)
  }
  for (const [i, r] of c.rooms.entries()) {
    if (
      r.id !== i ||
      r.w !== p.cell ||
      r.d !== p.cell ||
      r.x !== ((i % p.cols) + 0.5) * p.cell ||
      r.z !== (Math.floor(i / p.cols) + 0.5) * p.cell
    )
      fail('Raum ' + i)
    for (const s of [-1, 1]) {
      visited.add(key(true, r.x + (s * r.w) / 2, r.z))
      visited.add(key(false, r.x, r.z + (s * r.d) / 2))
    }
  }
  for (const piece of [...walls, ...c.portals]) {
    if ('surface' in piece && piece.surface === 'upright') continue
    const vertical = piece.d > piece.w
    const len = Math.max(piece.w, piece.d)
    if (Math.min(piece.w, piece.d) !== 0.2 || len > p.cell || len <= 0.2) fail('Wandquerschnitt')
    const u = vertical ? piece.z : piece.x,
      mid = (Math.floor(u / p.cell) + 0.5) * p.cell
    put(vertical, vertical ? piece.x : mid, vertical ? mid : piece.z, u - mid - len / 2, u - mid + len / 2)
  }
  if (visited.size !== sides.size) fail('Nicht zugeordnete Kanten')
  for (const k of visited) {
    const cuts = sides.get(k)
    if (!cuts || cuts.length > 6) throw Error(p.id + ' / Fuge ' + k)
    const pairs = Array.from({ length: cuts.length / 2 }, (_, i) => cuts.slice(i * 2, i * 2 + 2)).sort(
      (a, b) => a[0] - b[0]
    )
    let previous = -p.cell / 2
    for (const [a, b] of pairs) {
      if (Math.abs(a - previous) > 1e-5) fail('Lücke / Überlappung ' + k)
      previous = b
    }
    if (Math.abs(previous - p.cell / 2) > 1e-5) fail('Offene Fuge ' + k)
  }
  for (const [i, p] of c.portals.entries()) {
    if (!p.height || p.height < 1.8 || p.height > l.ceiling) fail('Lichte Höhe ' + i)
  }
  const uprights = walls.filter((w) => w.surface === 'upright')
  if (
    uprights.length !== 2 ||
    ![-1, 1].every((s) =>
      uprights.some((w) => Math.abs(w.x - l.exit.x - s * 1.31) < 1e-6 && w.z === 0.625 && w.w === 0.2 && w.d === 1.25)
    )
  )
    fail('Zielrahmen')
}
export function candidate(p: Profile, seed: number) {
  let free: Set<string> | undefined
  let draft: CampaignLevel | undefined
  if (p.theme === 'airport') {
    draft = layout(p, seed).level
    furnish(draft)
    free = freeAirportPassages(draft)
  }
  const { level, extra, hall, reserved } = layout(p, seed, free)
  const retained = new Map<number, Instance[]>()
  for (const id of reserved) retained.set(id, [])
  if (draft) for (const item of draft.campaign.instances) retained.get(item.room)?.push(item)
  furnish(level, hall, retained)
  if (free) widenAirport(level, free)
  level.campaign.revision = revision(level)
  const raw = canonical(level)
  const baked: CampaignLevel = JSON.parse(raw)
  checkArchitecture(baked, p)
  validateAssets(baked)
  const report = analyze(baked)
  if (report.cycles !== p.loops || report.deadEnds < 1 || !report.replaceable)
    throw Error('Keine echte Alternativroute oder Sackgasse')
  return { level: baked, report, extra, raw }
}
export type Candidate = ReturnType<typeof candidate>
function entry(level: CampaignLevel, raw: string): CatalogEntry {
  const { id, title, slot, difficulty, revision } = level.campaign
  return {
    id,
    title,
    slot,
    difficulty,
    revision,
    theme: level.id,
    version: level.version,
    seed: level.seed,
    file: '/levels/' + id + '.json',
    sha256: digest(raw),
  }
}
const read = (dir: string, file: string) => readFileSync(join(dir, file), 'utf8')
export const selections = () => JSON.parse(read('tools/levels', 'selection.json')) as Record<string, number>
export const release = resolve('public/levels')
export function inspect(dir: string, p: Profile, catalog: Catalog) {
  const raw = read(dir, p.id + '.json')
  const level: CampaignLevel = JSON.parse(raw)
  if (
    raw !== canonical(level) ||
    canonical(entry(level, raw)) !== canonical(catalog.levels.find((e) => e.id === p.id) ?? null)
  )
    throw Error(p.id + ' / Dateiintegrität oder Index')
  checkArchitecture(level, p)
  validateAssets(level)
  const report = analyze(level)
  if (report.cycles !== p.loops || !report.replaceable || !report.deadEnds) throw Error(p.id + ' / Strukturprofil')
  return { level, report, play: drive(level, report) }
}
export type Checked = ReturnType<typeof inspect>
export function verify(dir = release, seeds = selections()) {
  inventory(true)
  const raw = read(dir, 'index.json'),
    index: Catalog = JSON.parse(raw)
  if (
    index.schema !== schema ||
    raw !== canonical(index) ||
    index.levels.length !== profiles.length ||
    readdirSync(dir).filter((name) => name !== '.DS_Store').length !== profiles.length + 1
  )
    throw Error('Katalog unvollständig oder fremde Dateien')
  return profiles.map((p, i) => {
    const e = index.levels[i]
    if (e.id !== p.id || e.seed !== seeds[p.id]) throw Error(p.id + ' / Freigabe')
    return inspect(dir, p, index)
  })
}

// Build and verify beside the destination. Never modify a live card in place.
// Unchanged maps keep their original inode and mtime on single-card updates.
export function bake(dir = release, seeds = selections(), only?: string, stageTest?: (dir: string) => void) {
  dir = resolve(dir)
  if (only && !profiles.some((p) => p.id === only)) throw Error('Unbekannter Platz ' + only)
  if (existsSync(dir)) {
    const allowed = new Set(['index.json', '.DS_Store', ...profiles.map((p) => p.id + '.json')])
    if (readdirSync(dir).some((f) => !allowed.has(f))) throw Error('Fremde Daten im Ausgabeordner ' + dir)
  }
  mkdirSync(dirname(dir), { recursive: true })
  const temp = mkdtempSync(join(dirname(dir), '.restlicht-'))
  const stage = join(temp, 'levels'),
    saved = join(temp, 'previous')
  mkdirSync(stage)
  try {
    const index: Catalog = { schema, levels: [] }
    for (const p of profiles) {
      const file = p.id + '.json'
      if (only && only !== p.id) {
        linkSync(join(dir, file), join(stage, file))
        const original: Catalog = JSON.parse(read(dir, 'index.json'))
        index.levels.push(original.levels.find((e) => e.id === p.id)!)
      } else {
        const { level, raw } = candidate(p, seeds[p.id])
        index.levels.push(entry(level, raw))
        writeFileSync(join(stage, file), raw)
      }
    }
    writeFileSync(join(stage, 'index.json'), canonical(index))
    stageTest?.(stage)
    const result = verify(stage, seeds)
    if (existsSync(dir)) renameSync(dir, saved)
    try {
      renameSync(stage, dir)
    } catch (error) {
      if (existsSync(saved)) renameSync(saved, dir)
      throw error
    }
    rmSync(saved, { recursive: true, force: true })
    return result
  } finally {
    if (!existsSync(saved)) rmSync(temp, { recursive: true, force: true })
  }
}
