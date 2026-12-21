import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { models } from '../public/assets/models/manifest.json'
import { validateAssets } from '../tools/levels/assets'

const load = (theme: string, slot: number): CampaignLevel =>
  JSON.parse(readFileSync('public/levels/' + theme + '-0' + slot + '.json', 'utf8'))

it.each([1, 2, 3])('Office 0%i hält die Leuchte hinter dem Telefonplatz', (slot) => {
  const level = load('office', slot)
  const { instances, lights } = level.campaign
  const lamps = instances.filter((i) => i.model === 'tasklamp')
  expect(lamps).toHaveLength(slot + 1)
  if (slot === 1) expect(lamps.some((i) => i.parent === '28/desk')).toBe(true)
  for (const lamp of lamps) {
    const desk = instances.find((i) => i.id === lamp.parent)!
    expect(desk).toMatchObject({ model: 'desk', id: lamp.mount, room: lamp.room, yaw: lamp.yaw })
    expect(lamp.y).toBeCloseTo(desk.y + models.desk.anchors.tabletop[1], 6)
    expect(lamp.x).toBeCloseTo(desk.x - Math.sin(desk.yaw) * 0.215, 5)
    expect(lamp.z).toBeCloseTo(desk.z - Math.cos(desk.yaw) * 0.215, 5)
    expect(lights.some((l) => l.mount === lamp.id)).toBe(false)
  }
  lamps[0].x += 0.02
  expect(() => validateAssets(level)).toThrow(/Gelenkleuchte/)
})

it.each([1, 2, 3])('Airport 0%i belädt genau einen Wagen der Wartehalle', (slot) => {
  const level = load('airport', slot)
  const { instances } = level.campaign
  const bags = instances.filter((i) => i.model === 'suitcase')
  expect(bags).toHaveLength(1)
  const bag = bags[0]
  const cart = instances.find((i) => i.id === bag.parent)!
  expect(cart).toMatchObject({ model: 'cart', id: bag.mount, room: bag.room, yaw: bag.yaw })
  expect(instances.some((i) => i.id === cart.room + '/island')).toBe(true)
  expect(bag.y - cart.y).toBeCloseTo(0.262975, 6)
  expect(bag.x - cart.x).toBeCloseTo(Math.sin(cart.yaw) * 0.145, 5)
  expect(bag.z - cart.z).toBeCloseTo(Math.cos(cart.yaw) * 0.145, 5)
  bag.y += 0.01
  expect(() => validateAssets(level)).toThrow(/Kabinenkoffer/)
})

it('legt die Kofferrückseite bündig auf vier Querstreben des geneigten Gepäckwagens', async () => {
  const read = async (id: 'cart' | 'suitcase') => {
    const bytes = readFileSync('public/' + models[id].file)
    const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
    scene.updateMatrixWorld(true)
    return scene
  }
  const [cart, bag] = await Promise.all([read('cart'), read('suitcase')])
  bag.position.set(0, 0.262975, 0.145)
  bag.updateMatrixWorld(true)
  for (const z of [0.038, 0.112, 0.186, 0.26]) {
    const down = new Raycaster(new Vector3(0, 0.5, z), new Vector3(0, -1, 0))
    const up = new Raycaster(new Vector3(0, 0, z), new Vector3(0, 1, 0))
    const rack = down.intersectObject(cart)[0].point
    expect(up.intersectObject(bag)[0].point.distanceTo(rack)).toBeLessThan(0.0001)
  }
})

it.each([1, 2, 3])('Tunnels 0%i verbindet eine freie Seitenwand mit der Decke', (slot) => {
  const level = load('tunnels', slot)
  const { instances, rooms } = level.campaign
  const ladders = instances.filter((i) => i.model === 'ladder')
  expect(ladders).toHaveLength(1)
  const ladder = ladders[0]
  const room = rooms[ladder.room]
  const lamp = instances.find((i) => i.id === ladder.parent)!
  expect(lamp).toMatchObject({ model: 'cage', mount: ladder.mount, z: room.z, yaw: ladder.yaw })
  const wall = level.walls.find((w) => w.id === ladder.mount)!
  expect(wall).toMatchObject({ surface: 'solid', d: room.d })
  expect(ladder.x).toBeCloseTo(wall.x + Math.sin(ladder.yaw) * wall.w / 2, 5)
  expect(ladder.z).toBeCloseTo(lamp.z - 1.36, 5)
  expect(ladder.y + models.ladder.anchors.ceiling[1]).toBeCloseTo(level.ceiling, 6)
  const edge = Math.abs(room.x - ladder.x) - models.ladder.max[2]
  expect(edge - models.traverse.dimensions[0] / 2).toBeGreaterThan(0.025)
  ladder.z += 0.02
  expect(() => validateAssets(level)).toThrow(/Steigleiter/)
})
