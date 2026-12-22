import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { RADIUS } from '../src/sim'
import { models } from '../public/assets/models/manifest.json'
import { validateAssets } from '../tools/levels/assets'

const load = (theme: string, slot: number): CampaignLevel =>
  JSON.parse(readFileSync('public/levels/' + theme + '-0' + slot + '.json', 'utf8'))

it.each([1, 2, 3])('Office 0%i hat eine Stechuhr neben einer Nebentür ohne Garderobe', (slot) => {
  const level = load('office', slot)
  const { instances } = level.campaign
  const clocks = instances.filter((i) => i.model === 'timeclock')
  expect(clocks).toHaveLength(1)
  const clock = clocks[0]
  const door = instances.find((i) => i.id === clock.parent)!
  expect(door).toMatchObject({ model: 'sidedoor', room: clock.room, mount: clock.mount, yaw: clock.yaw })
  expect(level.walls.find((w) => w.id === clock.mount)?.surface).toBe('solid')
  expect(instances.some((i) => i.model === 'coatrack' && i.parent === clock.parent)).toBe(false)
  expect(clock.y).toBe(1.16)
  expect(models.timeclock.max[2]).toBeLessThan(RADIUS)
  const gap = Math.hypot(clock.x - door.x, clock.z - door.z) -
    (models.sidedoor.dimensions[0] + models.timeclock.dimensions[0]) / 2
  expect(gap).toBeCloseTo(0.18, 5)
  clock.x += 0.02 * Math.cos(clock.yaw)
  clock.z -= 0.02 * Math.sin(clock.yaw)
  expect(() => validateAssets(level)).toThrow(/Stechuhr/)
})

it.each([1, 2, 3])('Airport 0%i parkt die Fluggasttreppe parallel zum Glas auf dem Vorfeld', (slot) => {
  const level = load('airport', slot)
  const { instances, rooms } = level.campaign
  const stairs = instances.filter((i) => i.model === 'airstairs')
  expect(stairs).toHaveLength(1)
  const stair = stairs[0]
  expect(stair).toMatchObject({ mount: 'apron', yaw: 0, y: -0.7, z: level.depth / 2 + 14 })
  const bay = rooms[stair.room]
  expect(bay.x + bay.w / 2).toBe(level.width)
  expect(Math.abs(stair.z - bay.z)).toBeLessThanOrEqual(bay.d / 2)
  expect(stair.x + models.airstairs.min[0] - level.width).toBeCloseTo(12.7)
  expect(stair.x + models.airstairs.max[0] - level.width).toBeCloseTo(14.7)
  for (const other of instances.filter((i) => i.mount === 'apron' && i !== stair)) {
    const dx = Math.abs(stair.x - other.x) - (models.airstairs.dimensions[0] + models[other.model].dimensions[0]) / 2
    const dz = Math.abs(stair.z - other.z) - (models.airstairs.dimensions[2] + models[other.model].dimensions[2]) / 2
    expect(Math.max(dx, dz)).toBeGreaterThan(0)
  }
  stair.y += 0.01
  expect(() => validateAssets(level)).toThrow(/Vorfeld/)
  instances.splice(instances.indexOf(stair), 1)
  expect(() => validateAssets(level)).toThrow(/Vorfeld.*airstairs/)
})

it.each([1, 2, 3])('Tunnels 0%i setzt Kabeltrommeln nur auf getrennte Wartungskisten', (slot) => {
  const level = load('tunnels', slot)
  const { instances } = level.campaign
  const reels = instances.filter((i) => i.model === 'cablereel')
  expect(reels).toHaveLength(slot === 1 ? 2 : 3)
  expect(new Set(reels.map((i) => i.parent)).size).toBe(reels.length)
  for (const reel of reels) {
    const crate = instances.find((i) => i.id === reel.parent)!
    expect(crate).toMatchObject({ model: 'crate', id: reel.mount, room: reel.room, yaw: reel.yaw, x: reel.x, z: reel.z })
    expect(reel.y - crate.y).toBeCloseTo(1.0985, 6)
  }
  reels[0].y = models.crate.anchors.lid[1]
  expect(() => validateAssets(level)).toThrow(/Deckelsicken/)
})

it('stützt alle vier Gummisohlen auch an den Ecken auf den echten Deckelsicken ab', async () => {
  const bytes = readFileSync('public/' + models.crate.file)
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  scene.updateMatrixWorld(true)
  const reel = load('tunnels', 1).campaign.instances.find((i) => i.model === 'cablereel')!
  for (const key of ['footFL', 'footFR', 'footRL', 'footRR'] as const) {
    const [x, y, z] = models.cablereel.anchors[key]
    for (const dx of [-0.019, 0, 0.019]) for (const dz of [-0.012, 0, 0.012]) {
      const ray = new Raycaster(new Vector3(x + dx, 1.2, z + dz), new Vector3(0, -1, 0))
      const [hit] = ray.intersectObject(scene, true)
      expect(hit.point.y).toBeCloseTo(reel.y + y, 5)
    }
  }
})
