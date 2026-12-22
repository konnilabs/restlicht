import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, it } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import type { CampaignLevel } from '../src/campaign'
import { clearAt } from '../src/sim'
import { validateAssets } from '../tools/levels/assets'

const load = (theme: string, slot: number): CampaignLevel =>
  JSON.parse(readFileSync('public/levels/' + theme + '-0' + slot + '.json', 'utf8'))

it.each([1, 2, 3])('Office 0%i hält den Zugang zum Wasserspender frei und sperrt seine Stellfläche', (slot) => {
  const level = load('office', slot)
  const { instances, rooms } = level.campaign
  const coolers = instances.filter((i) => i.model === 'cooler')
  expect(coolers).toHaveLength(1)
  const cooler = coolers[0]
  const { x, y, z, yaw, room } = cooler
  expect(rooms[room].zone).toBe('junction')
  expect(y).toBe(0)
  expect(instances.some((i) => i.room === room && i.model === 'pinboard')).toBe(false)
  const solids = [...level.walls, ...level.obstacles]
  expect(level.obstacles.filter((o) => o.kind === 'cooler')).toHaveLength(1)
  expect(clearAt(solids, x, z)).toBe(false)
  const distance = models.cooler.max[2] + 0.35
  expect(clearAt(solids, x + Math.sin(yaw) * distance, z + Math.cos(yaw) * distance)).toBe(true)
  cooler.x += Math.sin(yaw) * 0.02
  cooler.z += Math.cos(yaw) * 0.02
  expect(() => validateAssets(level)).toThrow(/Wasserspender/)
})

it.each([1, 2, 3])('Airport 0%i richtet alle Mikrofone zur Bedienseite der Schalter aus', (slot) => {
  const level = load('airport', slot)
  const { instances } = level.campaign
  const mics = instances.filter((i) => i.model === 'gatemic')
  expect(mics).toHaveLength(3)
  expect(new Set(mics.map((i) => i.parent)).size).toBe(3)
  for (const mic of mics) {
    const counter = instances.find((i) => i.id === mic.parent)!
    expect(counter).toMatchObject({ model: 'counter', id: mic.mount, yaw: mic.yaw, room: mic.room })
    const dx = mic.x - counter.x, dz = mic.z - counter.z
    const c = Math.cos(counter.yaw), s = Math.sin(counter.yaw)
    expect(c * dx - s * dz).toBeCloseTo(-0.46, 5)
    expect(s * dx + c * dz).toBeCloseTo(0.14, 5)
    expect(mic.y).toBe(models.counter.anchors.worktop[1])
  }
  mics[0].y += 0.005
  expect(() => validateAssets(level)).toThrow(/Durchsagemikrofon/)
})

it('stützt das Mikrofon über die gesamte Gummisohle auf der modellierten Theke ab', async () => {
  const bytes = readFileSync('public/' + models.counter.file)
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  scene.updateMatrixWorld(true)
  for (const dx of [-0.07, 0, 0.07]) for (const dz of [-0.09, 0, 0.09]) {
    const ray = new Raycaster(new Vector3(-0.46 + dx, 1.5, 0.14 + dz), new Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(scene, true)
    expect(hit.point.y).toBeCloseTo(models.counter.anchors.worktop[1], 5)
  }
})

it.each([1, 2, 3])('Tunnels 0%i setzt die Faltenbälge auf das äußere Deckenrohr', (slot) => {
  const level = load('tunnels', slot)
  const { instances, rooms } = level.campaign
  const joints = instances.filter((i) => i.model === 'bellows')
  expect(joints).toHaveLength(slot + 1)
  for (const joint of joints) {
    const parent = instances.find((i) => i.id === joint.parent)!
    expect(parent).toMatchObject({ model: 'traverse', yaw: 0, room: joint.room })
    expect(rooms[joint.room].zone).toBe('passage')
    expect(joint.yaw).toBe(0)
    const [x, y, z] = models.traverse.anchors.pipe4
    expect(joint.x - parent.x).toBeCloseTo(x, 5)
    expect(joint.y - parent.y).toBeCloseTo(y, 5)
    expect(joint.z - parent.z).toBeCloseTo(z - 1.1, 5)
    expect(joint.y + models.bellows.max[1]).toBeLessThan(level.ceiling)
    expect(joint.z + models.bellows.max[2]).toBeLessThan(parent.z + models.traverse.min[2])
  }
  joints[0].x += 0.01
  expect(() => validateAssets(level)).toThrow(/Faltenbalg/)
})
