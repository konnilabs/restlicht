import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { candidate, canonical, type Candidate } from './catalog'
import type { Profile } from './layout'
import { plan } from './plan'

// Compare route signatures and floor plans in a unit square. Keep the highest
// similarity over all eight rotations/reflections, including swapped axes.
function fingerprint({ level, report }: Candidate) {
  const c = level.campaign
  const degrees = c.rooms.map(() => 0)
  for (const p of c.portals) {
    degrees[p.a]++
    degrees[p.b]++
  }
  const sequence = report.rooms.map((i) => degrees[i] + (c.rooms[i].landmark ? '*' : ''))
  const variants = Array.from({ length: 8 }, (_, turn) => {
    const shape = new Set<number>()
    for (const p of c.portals) {
      let x = p.x / level.width,
        z = p.z / level.depth
      if (turn & 1) x = 1 - x
      if (turn & 2) z = 1 - z
      if (turn & 4) [x, z] = [z, x]
      shape.add(Math.round(x * 48) + 49 * Math.round(z * 48) + 2401 * Number(p.w > p.d !== !!(turn & 4)))
    }
    return shape
  })
  return { variants, sequence, cycles: report.cycles }
}
type Fingerprint = ReturnType<typeof fingerprint>
function similarity(a: Fingerprint, b: Fingerprint) {
  const set = a.variants[0]
  const geometry = Math.max(
    ...b.variants.map((s) => {
      let n = 0
      for (const key of set) if (s.has(key)) n++
      return (2 * n) / (s.size + set.size)
    })
  )
  const sample = (s: string[], i: number) => s[Math.floor((s.length * i) / 32)]
  const route =
    Array.from({ length: 32 }, (_, i) => Number(sample(a.sequence, i) === sample(b.sequence, i))).reduce<number>(
      (x, y) => x + y,
      0
    ) / 32
  return geometry * 0.6 + route * 0.3 + 0.1 / (1 + Math.abs(a.cycles - b.cycles))
}
export type SearchOptions = { dir: string; seed: number; budget: number; approved?: Record<string, number> }
export function search(profiles: Profile[], { dir, seed, budget, approved }: SearchOptions) {
  const history = new Map<string, Fingerprint[]>()
  const records = []
  for (const p of profiles) {
    const target = join(dir, p.id)
    mkdirSync(target, { recursive: true })
    const previous = history.get(p.theme) ?? []
    const valid = [],
      rejected = []
    for (let i = 0; i < budget; i++) {
      const n = seed + i
      try {
        const data = candidate(p, n)
        const f = fingerprint(data)
        const { length, branches, cycles, replaceable, sight, deadEnds } = data.report
        const similarityMax = Math.max(0, ...previous.map((a) => similarity(f, a)))
        if (similarityMax > 0.94) throw Error('Grundriss in diesem Thema bereits vorhanden')
        const difference = {
          length: Math.abs(length - p.length) / p.length,
          branches: Math.abs(branches - p.branches) / p.branches,
          diversity: similarityMax,
          shortcuts: Math.max(0, 0.27 - (replaceable ?? 0)),
          landmarks: 1 / (1 + sight.landmarkReadableEstimate),
        }
        const score =
          difference.length * 5 +
          difference.branches * 2 +
          difference.diversity * 0.45 +
          difference.shortcuts * 0.8 +
          difference.landmarks * 0.15
        valid.push({
          data,
          f,
          stats: { seed: n, score, length, branches, cycles, deadEnds, replaceable, difference },
        })
      } catch (error) {
        rejected.push({ seed: n, reason: (error as Error).message })
      }
    }
    valid.sort((a, b) => a.stats.score - b.stats.score || a.stats.seed - b.stats.seed)
    writeFileSync(
      join(target, 'search.json'),
      canonical({ profile: p, seed, budget, rejected, valid: valid.map((v) => v.stats) })
    )
    if (!valid.length) throw Error(p.id + ' – Suchbudget erschöpft. Gründe in ' + target + '/search.json')
    const selected = valid.find((v) => v.stats.seed === approved?.[p.id]) ?? valid[0]
    const finalists = valid.slice(0, 3)
    if (!finalists.includes(selected)) finalists.push(selected)
    for (const { data, stats } of finalists) {
      const path = join(target, String(stats.seed))
      writeFileSync(path + '.svg', plan(data.level, data.report))
      // Full candidates and solutions stay in the local work directory.
      writeFileSync(path + '.json', data.raw)
      writeFileSync(path + '.report.json', canonical({ report: data.report, openings: data.extra }))
    }
    previous.push(selected.f)
    history.set(p.theme, previous)
    records.push({
      id: p.id,
      title: p.title,
      budget,
      valid: valid.length,
      selected: selected.stats.seed,
      finalists: finalists.map((v) => v.stats),
    })
    console.log(
      p.id,
      valid.length + '/' + budget,
      'gültig ·',
      finalists
        .map(
          ({ stats: s }) =>
            s.seed + ' (' + s.length.toFixed(1) + ' m, ' + s.branches + ' Abzweige, μ=' + s.cycles + ')'
        )
        .join(' · ')
    )
  }
  writeFileSync(join(dir, 'shortlist.json'), canonical(records))
  return records
}
