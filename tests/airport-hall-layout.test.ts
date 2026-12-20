import { expect, it } from 'vitest'
import { candidate, canonical } from '../tools/levels/catalog'
import type { Campaign, Portal } from '../src/campaign'
import { graphStats } from '../tools/levels/analyzerGraph'
import { freeAirportPassages, furnish } from '../tools/levels/assets'
import { layout, profiles } from '../tools/levels/layout'

function topology(c: Campaign) {
  return graphStats(c.rooms.length, c.portals.map(({ a, b }) => [a, b, 1]), c.spawn, c.goal)
}

// Alternative candidates from the normal seed search, independent of the
// released maps. Each pair must choose different sites with the same rules.
it.each([
  { id: 'airport-01', seeds: [387294, 387295] },
  { id: 'airport-02', seeds: [387301, 387302] },
  { id: 'airport-03', seeds: [387335, 387349] },
])('$id platziert die Halle reproduzierbar und erhält geschützte Verbindungen', ({ id, seeds }) => {
  const p = profiles.find((entry) => entry.id === id)!
  const sites = new Set<number>()
  for (const seed of seeds) {
    const { level: draft } = layout(p, seed)
    furnish(draft)
    const free = freeAirportPassages(draft)
    const { level, hall } = layout(p, seed, free)
    const before = draft.campaign
    const after = level.campaign
    expect(layout(p, seed, free).level).toEqual(level)
    const corner = Math.min(...hall)
    sites.add(corner)
    expect(hall).toEqual(new Set([corner, corner + 1, corner + p.cols, corner + p.cols + 1]))
    const inside = after.portals.filter(({ a, b }) => hall.has(a) && hall.has(b))
    expect(inside).toHaveLength(4)
    for (const link of inside) {
      expect(link.height).toBe(p.ceiling)
      expect(Math.max(link.w, link.d)).toBe(p.cell)
    }

    const initial = topology(before)
    const result = topology(after)
    expect(result.length).toBe(initial.length)
    expect(result.cycles).toBe(p.loops)
    expect(result.reachable).toBe(before.rooms.length)
    const links = new Set(after.portals.map(({ a, b }) => a + '/' + b))
    for (const edge of initial.edges) {
      const { a, b } = before.portals[edge]
      expect(links.has(a + '/' + b)).toBe(true)
    }
    const reserved = new Set([...free].flatMap((key) => key.split('/').map(Number)))
    for (const r of before.rooms) if (r.landmark) reserved.add(r.id)
    const touches = ({ a, b }: Portal) => reserved.has(a) || reserved.has(b)
    expect(after.portals.filter(touches)).toEqual(before.portals.filter(touches))
  }
  expect(sites.size).toBe(seeds.length)
})

// These halls change the global priority of kiosks outside the protected
// rooms. Neither an additional shop nor a displaced one belongs at the opening.
it.each([387299, 387340])('behält Kioske an freien Übergängen bei Seed %i', (seed) => {
  const p = profiles.find((entry) => entry.id === 'airport-02')!
  const { level: draft } = layout(p, seed)
  furnish(draft)
  const free = freeAirportPassages(draft)
  const fixed = new Set([...free].flatMap((key) => key.split('/').map(Number)))
  const kiosks = (c: Campaign) => c.instances.filter((i) => i.model === 'kiosk' && fixed.has(i.room))
  expect(kiosks(candidate(p, seed).level.campaign)).toEqual(JSON.parse(canonical(kiosks(draft.campaign))))
})
