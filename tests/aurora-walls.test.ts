import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { RADIUS } from '../src/sim'
import { models } from '../public/assets/models/manifest.json'
import { validateAssets } from '../tools/levels/assets'

const load = (theme: string, slot: number): CampaignLevel =>
  JSON.parse(readFileSync('public/levels/' + theme + '-0' + slot + '.json', 'utf8'))

it.each([1, 2, 3])('Office 0%i trägt eine Garderobe neben einer geschlossenen Nebentür', (slot) => {
  const level = load('office', slot)
  const { instances } = level.campaign
  const racks = instances.filter((i) => i.model === 'coatrack')
  expect(racks).toHaveLength(1)
  const rack = racks[0]
  const door = instances.find((i) => i.id === rack.parent)!
  expect(door).toMatchObject({ model: 'sidedoor', room: rack.room, mount: rack.mount, yaw: rack.yaw })
  expect(level.walls.find((w) => w.id === rack.mount)?.surface).toBe('solid')
  expect(rack.y).toBe(0.85)
  expect(models.coatrack.max[2]).toBeLessThan(RADIUS)
  const clearance = Math.hypot(door.x - rack.x, door.z - rack.z) -
    (models.sidedoor.dimensions[0] + models.coatrack.dimensions[0]) / 2
  expect(clearance).toBeCloseTo(0.2, 5)
  rack.x += 0.02 * Math.cos(rack.yaw)
  rack.z -= 0.02 * Math.sin(rack.yaw)
  expect(() => validateAssets(level)).toThrow(/Garderobe/)
})

it.each([1, 2, 3])('Airport 0%i hat eine Schließfachfront mit freiem Zugang an der Westwand', (slot) => {
  const level = load('airport', slot)
  const { instances, rooms } = level.campaign
  const banks = instances.filter((i) => i.model === 'lockers')
  expect(banks).toHaveLength(1)
  const bank = banks[0]
  const wall = level.walls.find((w) => w.id === bank.mount)!
  expect(wall).toMatchObject({ surface: 'solid', x: 0, d: rooms[bank.room].d, z: bank.z })
  expect(bank.x).toBeCloseTo(wall.w / 2, 6)
  expect(bank.yaw).toBeCloseTo(Math.PI / 2, 5)
  expect(bank.y + models.lockers.min[1] - 0.132).toBeCloseTo(0.018, 6)
  expect(models.lockers.max[2]).toBeLessThan(RADIUS)
  expect(instances.some((i) => i.room === bank.room && i.model === 'kiosk')).toBe(false)
  const outer = bank.x + models.lockers.max[2] + 1.2
  for (const o of level.obstacles)
    if (Math.abs(o.z - bank.z) < models.lockers.max[0] + o.d / 2)
      expect(o.x - o.w / 2).toBeGreaterThanOrEqual(outer)
  bank.z += 0.05
  expect(() => validateAssets(level)).toThrow(/Westwand/)
})

it.each([1, 2, 3])('Tunnels 0%i beschriftet jeden Zugang auf der Gangseite ohne Rohrkontakt', (slot) => {
  const level = load('tunnels', slot)
  const { rooms, portals, instances } = level.campaign
  const signs = instances.filter((i) => i.model === 'pumpsign')
  const entries = portals.filter((p) => rooms[p.a].landmark || rooms[p.b].landmark)
  expect(entries).toHaveLength([6, 6, 7][slot - 1])
  expect(signs).toHaveLength(entries.length)
  expect(entries.filter((p) => p.w > p.d)).toHaveLength([5, 4, 2][slot - 1])
  for (const p of entries) {
    const [target, corridor] = rooms[p.a].landmark ? [p.a, p.b] : [p.b, p.a]
    const plates = signs.filter((i) => i.mount === 'lintel/' + p.a + '/' + p.b)
    expect(plates).toHaveLength(1)
    const plate = plates[0]
    expect(plate.room).toBe(corridor)
    expect(plate.variant).toBe(String(target + 1).padStart(2, '0'))
    const nx = Math.sign(rooms[corridor].x - p.x), nz = Math.sign(rooms[corridor].z - p.z)
    expect(Math.sin(plate.yaw)).toBeCloseTo(nx, 5)
    expect(Math.cos(plate.yaw)).toBeCloseTo(nz, 5)
    expect(plate.x).toBeCloseTo(p.x + nx * p.w / 2, 5)
    expect(plate.z).toBeCloseTo(p.z + nz * p.d / 2, 5)
    expect(plate.y + models.pumpsign.min[1] - p.height! - 0.09).toBeCloseTo(0.03, 5)
    const pipeBottom = level.ceiling - 0.29 - 0.125
    expect(pipeBottom - plate.y - models.pumpsign.max[1]).toBeCloseTo(0.035, 5)
  }
  const first = signs[0]
  first.y += 0.04
  expect(() => validateAssets(level)).toThrow(/Pumpenraumschild/)
  first.y -= 0.04
  first.variant = '00'
  expect(() => validateAssets(level)).toThrow(/Pumpenraumschild/)
  instances.splice(instances.indexOf(first), 1)
  expect(() => validateAssets(level)).toThrow(/Pumpenraumschild je Zugang/)
})
