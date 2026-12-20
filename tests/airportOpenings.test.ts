import { describe, expect, it } from 'vitest'
import type { CampaignLevel, Portal } from '../src/campaign'
import { clearAt } from '../src/sim'
import { furnish } from '../tools/levels/assets'
import { candidate, canonical } from '../tools/levels/catalog'
import { layout, profiles } from '../tools/levels/layout'

// Historical room pairs from the green points in docs/airport-hallen.
// Exercise the same three seeds even if a future release selects new maps.
const study = [
  { id: 'airport-01', seed: 387332, pairs: '6/7 16/17 21/22 53/62 61/70' },
  {
    id: 'airport-02',
    seed: 387297,
    pairs: '4/5 6/7 20/21 22/23 31/42 36/37 45/56 46/47 49/50 53/54 54/65 57/68 64/65 85/96',
  },
  {
    id: 'airport-03',
    seed: 387340,
    pairs: '1/2 9/10 19/20 24/25 29/30 37/49 39/40 42/43 51/63 52/53 53/65 75/76 79/80 81/93 91/92 111/112 114/115 118/119',
  },
]
const key = (p: Portal) => p.a + '/' + p.b
const span = (p: Portal) => Math.max(p.w, p.d)

describe.each(study)('Abflughalle $id', ({ id, seed, pairs }) => {
  const profile = profiles.find((p) => p.id === id)!

  it('öffnet alle grün markierten Übergänge zusammen und erhält die Einrichtung beider Seiten', () => {
    const before = layout(profile, seed).level
    furnish(before)
    const { level } = candidate(profile, seed)
    const portals = new Map(level.campaign.portals.map((p) => [key(p), p]))
    const rooms = new Set<number>()
    for (const pair of pairs.split(' ')) {
      const p = portals.get(pair)!
      expect(p, pair).toBeDefined()
      expect(span(p), pair).toBeGreaterThanOrEqual(8.6)
      expect(p.height, pair).toBeGreaterThanOrEqual(6.55)
      rooms.add(p.a)
      rooms.add(p.b)
    }
    const items = (l: CampaignLevel) =>
      l.campaign.instances.filter((i) => rooms.has(i.room)).sort((a, b) => a.id.localeCompare(b.id))
    expect(items(level)).toEqual(JSON.parse(canonical(items(before))))
  })

  it('verbindet Fensterfelder und hält die volle Breite der Öffnungen und die Hallenmitte begehbar', () => {
    const { level } = candidate(profile, seed)
    const { portals } = level.campaign
    const solids = [...level.walls, ...level.obstacles]
    const open = portals.filter((p) => span(p) === profile.cell && p.height === level.ceiling)
    expect(open.some((p) => p.w === profile.cell && p.x + p.w / 2 === level.width)).toBe(true)
    const seams = new Set(open.map(key))
    const corners = level.campaign.rooms.filter(({ id: a }) => {
      const b = a + 1, c = a + profile.cols
      return (
        seams.has(a + '/' + b) && seams.has(a + '/' + c) &&
        seams.has(b + '/' + (c + 1)) && seams.has(c + '/' + (c + 1))
      )
    })
    expect(corners).toHaveLength(1)
    const [room] = corners
    const cx = room.x + room.w / 2, cz = room.z + room.d / 2
    const islands = level.campaign.instances.filter((i) => i.id.endsWith('/island'))
    expect(islands).toHaveLength(4)
    // Both centre aisles retain 2.2 m between the seating islands.
    for (let d = -8; d <= 8; d += 0.25) {
      expect(clearAt(solids, cx + d, cz, 1.1)).toBe(true)
      expect(clearAt(solids, cx, cz + d, 1.1)).toBe(true)
    }
    for (const p of portals.filter((p) => span(p) > profile.wide)) {
      // Check shoulders as well as the centre. Leave space for the return wall at each end.
      const offset = span(p) / 2 - 0.5
      for (const u of [-offset, 0, offset]) {
        const x = p.w > p.d ? p.x + u : p.x
        const z = p.w > p.d ? p.z : p.z + u
        expect(clearAt(solids, x, z), key(p)).toBe(true)
      }
    }
  })
})
