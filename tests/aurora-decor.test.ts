import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { models } from '../public/assets/models/manifest.json'
import { validateAssets } from '../tools/levels/assets'

function load(world: string, slot: number): CampaignLevel {
  return JSON.parse(readFileSync('public/levels/' + world + '-0' + slot + '.json', 'utf8'))
}

it.each([1, 2, 3])('Office 0%i trägt die Kartons vollständig auf dem Schrank und hält Wanduhren frei', (slot) => {
  const level = load('office', slot)
  const { instances, rooms } = level.campaign
  const boxes = instances.filter((p) => p.model === 'archivebox')
  expect(boxes).toHaveLength(2 + slot)
  for (const [index, box] of boxes.entries()) {
    const cabinet = instances.find((p) => p.id === box.parent)!
    expect(cabinet.model).toBe('cabinet')
    expect(box.mount).toBe(cabinet.id)
    expect(box.yaw).toBe(cabinet.yaw)
    expect(box.y + models.archivebox.min[1]).toBeCloseTo(cabinet.y + models.cabinet.max[1], 6)
    const c = Math.cos(box.yaw), s = Math.sin(box.yaw)
    const dx = box.x - cabinet.x, dz = box.z - cabinet.z
    // Transform the actual bounds into the cabinet's frame, including the offset of the two lids.
    for (const [x, , z] of [models.archivebox.min, models.archivebox.max]) {
      expect(Math.abs(dx * c - dz * s + x)).toBeLessThan(models.cabinet.max[0])
      expect(Math.abs(dx * s + dz * c + z)).toBeLessThan(models.cabinet.max[2])
    }
    const a = rooms[box.room]
    for (const other of boxes.slice(0, index)) {
      const b = rooms[other.room]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2 * a.w)
    }
    for (const clock of instances.filter((p) => p.model === 'wallclock'))
      expect(Math.hypot(box.x - clock.x, box.z - clock.z)).toBeGreaterThanOrEqual(1.17)
  }
  boxes[0].y += 0.02
  expect(() => validateAssets(level)).toThrow(/Schrankdeckplatte/)
})

it.each([1, 2, 3])('Airport 0%i hängt eine Uhr zwischen die Lichtbänder der großen Halle', (slot) => {
  const level = load('airport', slot)
  const { instances, rooms } = level.campaign
  const clocks = instances.filter((p) => p.model === 'flipclock')
  expect(clocks).toHaveLength(1)
  const clock = clocks[0]
  const islands = instances.filter((p) => p.id.endsWith('/island'))
  expect(islands).toHaveLength(4)
  expect(clock.x).toBe(Math.min(...islands.map((i) => i.x)))
  expect(clock.z).toBe(Math.min(...islands.map((i) => rooms[i.room].z)))
  expect(clock.yaw).toBe(0)
  expect(clock.y + models.flipclock.min[1]).toBeCloseTo(3.64, 6)
  expect(clock.y + models.flipclock.max[1]).toBe(level.ceiling)
  for (const strip of instances.filter((i) => i.model === 'lightstrip' && i.room === clock.room))
    expect(Math.abs(strip.z - clock.z)).toBeGreaterThan((models.lightstrip.dimensions[2] + models.flipclock.dimensions[2]) / 2)
  clock.z += 0.1
  expect(() => validateAssets(level)).toThrow(/Fallblattuhr/)
})

it.each([1, 2, 3])('Tunnels 0%i hält den Kettenzug über dem Motor und neben den Deckenrohren', (slot) => {
  const level = load('tunnels', slot)
  const { instances, rooms } = level.campaign
  const hoists = instances.filter((p) => p.model === 'hoist')
  expect(hoists).toHaveLength(1)
  const hoist = hoists[0]
  const pump = instances.find((p) => p.id === hoist.parent)!
  expect(pump.model).toBe('pump')
  expect(hoist).toMatchObject({ x: pump.x, z: pump.z, yaw: pump.yaw, y: level.ceiling })
  expect(Math.abs(hoist.yaw)).toBeCloseTo(Math.PI / 2, 5)
  const bottom = hoist.y + models.hoist.anchors.hook[1]
  expect(bottom).toBeCloseTo(2.18, 6)
  expect(bottom - (pump.y + models.pump.max[1])).toBeCloseTo(0.34, 6)
  const gap = Math.abs(hoist.x - rooms[hoist.room].x) - models.hoist.max[2] - models.traverse.max[0]
  expect(gap).toBeGreaterThan(0.51)
  hoist.yaw *= -1
  expect(() => validateAssets(level)).toThrow(/Pumpenachse/)
})
