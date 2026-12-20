import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { models } from '../public/assets/models/manifest.json'
import { validateAssets } from '../tools/levels/assets'

it.each([1, 2, 3])('Airport 0%i trägt eine Lautsprecherzeile in der großen Halle', (slot) => {
  const level: CampaignLevel = JSON.parse(readFileSync('public/levels/airport-0' + slot + '.json', 'utf8'))
  const { instances, rooms, lights } = level.campaign
  const speakers = instances.filter((i) => i.model === 'speaker')
  const hall = new Set(instances.filter((i) => i.id.endsWith('/island')).map((i) => i.room))
  expect(speakers).toHaveLength(slot + 1)
  expect(speakers.filter((i) => hall.has(i.room))).toHaveLength(1)
  for (const [n, unit] of speakers.entries()) {
    const { x, y, z, yaw, mount, room } = unit
    const wall = level.walls.find((w) => w.id === mount)!
    const s = Math.round(Math.sin(yaw)), c = Math.round(Math.cos(yaw))
    expect(wall.surface).toBe('solid')
    expect(Math.max(wall.w, wall.d)).toBe(rooms[room].w)
    expect(wall.x > 0 && wall.x < level.width && wall.z > 0 && wall.z < level.depth).toBe(true)
    expect(x).toBeCloseTo(wall.x + s * wall.w / 2)
    expect(z).toBeCloseTo(wall.z + c * wall.d / 2)
    expect((rooms[room].x - x) * s + (rooms[room].z - z) * c).toBeGreaterThan(0)
    expect(y + models.speaker.min[1]).toBeGreaterThanOrEqual(4.8)
    expect(y + models.speaker.max[1]).toBeLessThan(level.ceiling)
    expect(lights.some((l) => l.mount === unit.id)).toBe(false)
    for (const other of speakers.slice(0, n)) {
      const a = rooms[room], b = rooms[other.room]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2 * a.w)
    }
  }
  const first = speakers[0]
  first.y = 4.93
  expect(() => validateAssets(level)).toThrow(/Innenwand|Montagehöhe/)
  first.y = 5.1
  first.x += Math.cos(first.yaw) * 0.3
  first.z -= Math.sin(first.yaw) * 0.3
  expect(() => validateAssets(level)).toThrow(/Innenwand/)
})
