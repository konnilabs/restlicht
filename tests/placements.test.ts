import { readFile } from 'node:fs/promises'
import { Box3, InstancedMesh, Line3, Matrix4, Raycaster, Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, assert, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { buildAirport } from '../src/airport'
import { outlets } from '../src/condensate'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'
import { route } from '../src/route'
import { clearAt, RADIUS } from '../src/sim'
import { buildOffice } from '../src/office'
import * as pipework from '../src/pipes'
import { buildTunnels, drains } from '../src/tunnels'
import type { Level } from '../src/types'

// Exercise the real architecture, without browser image loading or rasterisation.
vi.mock('../src/textures', () => ({ paint: () => new Texture() }))
afterEach(() => vi.restoreAllMocks())

function record(build: typeof buildOffice, level: Level, includePipes = false) {
  if (!includePipes) vi.spyOn(pipework, 'pipes').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'image').mockImplementation(() => new Texture())
  const model = vi.spyOn(Kit.prototype, 'model').mockImplementation(() => {})
  const boxes = vi.spyOn(Kit.prototype, 'box').mockImplementation(() => {})
  const labels = vi.spyOn(Kit.prototype, 'label').mockImplementation(() => {})
  const pictures = vi.spyOn(Kit.prototype, 'picture').mockImplementation(() => {})
  const tubes = vi.spyOn(Kit.prototype, 'tube').mockImplementation(() => {})
  const planes = vi.spyOn(Kit.prototype, 'plane').mockImplementation(() => {})
  const pipes = vi.spyOn(Kit.prototype, 'pipe').mockImplementation(() => {})
  const { scene, lights } = build(level)
  function placements(name: keyof typeof models) {
    const { min, max } = models[name]
    return model.mock.calls.filter(([id]) => id === name).map(([, x, y, z, yaw = 0, variant, scale = 1, pitch = 0]) => {
      const size = typeof scale === 'number' ? new Vector3().setScalar(scale) : new Vector3(...scale)
      const matrix = new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(pitch)).setPosition(x, y, z).scale(size)
      const point = (p: number[]) => new Vector3(...p).applyMatrix4(matrix)
      const bounds = new Box3(new Vector3(...min), new Vector3(...max)).applyMatrix4(matrix)
      return { bounds, point, yaw, variant, matrix }
    })
  }
  return {
    placements, scene, lights, planes: planes.mock.calls, boxes: boxes.mock.calls, labels: labels.mock.calls,
    pictures: pictures.mock.calls, tubes: tubes.mock.calls, pipes: pipes.mock.calls,
  }
}

// The cable brushes project 2.5 mm above the laminate. Use the GLB contact
// plane and its asymmetric footprint, not the top of the assembly's AABB.
type Placement = ReturnType<ReturnType<typeof record>['placements']>[number]
const worktop = ({ bounds, point }: Placement) => {
  const surface = bounds.clone()
  surface.min.y = surface.max.y = point(models.desk.anchors.tabletop).y
  surface.expandByVector(new Vector3(0, 1e-5, 0))
  return surface
}
const supported = (top: Box3, { min, max }: Box3) =>
  top.containsPoint(min) && top.containsPoint(new Vector3(max.x, min.y, max.z))

it('stellt je zwei Arbeitsplätze auf die Tischplatte mit Blick zu den Stühlen', () => {
  const level = levels[0]
  const { placements, boxes } = record(buildOffice, level)
  const stations = placements('workstation')
  const tables = placements('desk')
  const anchors = models.desk.anchors
  expect(stations).toHaveLength(18)
  expect(tables).toHaveLength(9)
  expect(boxes.some(([, , , w]) => w === models.desk.dimensions[0])).toBe(false)
  const desks = level.obstacles.filter((o) => o.kind === 'desk')
  expect(desks).toHaveLength(9)
  for (const desk of desks) {
    const table = tables.find(t => t.point(anchors.floor).distanceTo(new Vector3(desk.x, 0, desk.z)) < 1e-6)
    assert.isDefined(table)
    expect(table.yaw).toBe(Math.PI)
    for (const foot of [anchors.frontL, anchors.frontR, anchors.rearL, anchors.rearR]) {
      const p = table.point(foot)
      expect(p.y).toBeCloseTo(0, 6)
      expect(Math.abs(p.x-desk.x)).toBeLessThan(desk.w/2)
      expect(Math.abs(p.z-desk.z)).toBeLessThan(desk.d/2)
    }
    const surface = worktop(table)
    const pair = stations.filter(({ bounds }) => supported(surface, bounds))
    for (const mount of [anchors.left, anchors.right])
      expect(pair.some(s => s.point(models.workstation.anchors.tabletop).distanceTo(table.point(mount)) < 1e-6)).toBe(true)
    expect(pair.map((station) => station.yaw)).toEqual([Math.PI, Math.PI])
    expect(pair[0].bounds.intersectsBox(pair[1].bounds)).toBe(false)
  }
})

it('montiert die vier Abflugtafeln vollflächig an getrennten Wänden ohne Überschneidungen', () => {
  const level = levels[1]
  const boards = record(buildAirport, level).placements('departure')
  expect(boards.map((board) => board.variant).sort()).toEqual(['A', 'A', 'B', 'B'])
  const walls = level.walls.map(({ x, z, w, d }) =>
    new Box3().setFromCenterAndSize(new Vector3(x, level.ceiling / 2, z), new Vector3(w, level.ceiling, d))
  )
  const mounts = new Set<Box3>()
  for (const { bounds, point, variant, yaw } of boards) {
    expect(yaw).toBe(variant === 'A' ? 0 : -Math.PI / 2)
    const { min, max } = models.departure
    const back = new Box3().setFromPoints([point(min), point([max[0], max[1], min[2]])])
    const wall = walls.find((w) => w.clone().expandByScalar(1e-6).containsBox(back))
    assert.isDefined(wall)
    mounts.add(wall)
    bounds.expandByScalar(-1e-6)
    expect(walls.filter((w) => w.intersectsBox(bounds))).toEqual([])
  }
  expect(mounts.size).toBe(4)
})

it('setzt sieben Pumpen auf den Boden und richtet jedes Ventil am zugehörigen Flansch aus', () => {
  const level = levels[2]
  const { placements } = record(buildTunnels, level)
  const pumps = placements('pump')
  const valves = placements('valve')
  expect(pumps).toHaveLength(7)
  expect(valves).toHaveLength(7)
  const pads = level.obstacles.filter((o) => o.kind === 'pump')
  expect(pads).toHaveLength(7)
  for (const { x, z, yaw, w, d } of pads) {
    const pump = pumps.find((p) => p.point(models.pump.anchors.floor).distanceTo(new Vector3(x, 0, z)) < 1e-6)
    assert.isDefined(pump)
    expect(pump.yaw).toBe(yaw)
    const size = pump.bounds.getSize(new Vector3())
    expect(size.x).toBeCloseTo(w)
    expect(size.z).toBeCloseTo(d)
    const anchor = pump.point(models.pump.anchors.valve)
    const valve = valves.find((v) => v.point(models.valve.anchors.wall).distanceTo(anchor) < 1e-6)
    assert.isDefined(valve)
    expect(valve.yaw).toBe(yaw)
    for (const side of ['left', 'right'] as const)
      expect(valve.point(models.valve.anchors[side]).distanceTo(pump.point(models.pump.anchors[side]))).toBeLessThan(1e-6)
  }
})

it('verteilt beide Pflanzenformen auf die sieben Topfpositionen und hält Schild 04 frei', () => {
  const level = levels[0]
  const { placements, labels } = record(buildOffice, level)
  const pots = level.obstacles.filter((o) => o.kind === 'plant')
  const sign = labels.find(([text]) => text === '04')
  assert.isDefined(sign)
  const [, sx, sy, sz, sw, sh] = sign
  const potUnderSign = pots.find(({ x, z }) => Math.abs(x - sx) < sw / 2 && Math.abs(z - sz) < 1)
  assert.isDefined(potUnderSign)
  const seen = new Set()
  for (const name of ['plant', 'plant_b'] as const) {
    const plants = placements(name)
    expect(plants.length).toBeGreaterThan(0)
    const [width, , depth] = models[name].collision[0].size
    for (const { bounds, point } of plants) {
      const center = point(models[name].anchors.floor)
      const pot = pots.find(({ x, z }) => center.distanceTo(new Vector3(x, 0, z)) < 1e-6)
      assert.isDefined(pot)
      expect(seen.has(pot)).toBe(false)
      seen.add(pot)
      expect([pot.w, pot.d]).toEqual([width, depth])
      expect(bounds.min.y).toBeCloseTo(0)
      if (pot === potUnderSign) expect(bounds.max.y).toBeLessThan(sy - sh / 2)
    }
  }
  expect(pots).toHaveLength(7)
  expect(seen.size).toBe(pots.length)
})

it('lässt vor und hinter dem geschlossenen Schalter Platz und hält die Airport-Route frei', () => {
  const level = levels[1]
  const { placements } = record(buildAirport, level)
  const counters = placements('counter')
  const pads = level.obstacles.filter((o) => o.kind === 'counter')
  expect(counters).toHaveLength(1)
  expect(pads).toHaveLength(1)
  const { x, z, w, d } = pads[0]
  const { point, bounds } = counters[0]
  expect(point(models.counter.anchors.floor).toArray()).toEqual([x, 0, z])
  expect(point(models.counter.anchors.status).z).toBeGreaterThan(z)
  expect(bounds.min.y).toBeCloseTo(0)
  expect(point(models.counter.anchors.worktop).y).toBeLessThan(1.15)
  const mics = placements('gatemic')
  expect(mics).toHaveLength(1)
  expect(mics[0].yaw).toBe(counters[0].yaw)
  expect(mics[0].bounds.min.y).toBeCloseTo(point(models.counter.anchors.worktop).y, 5)
  expect(mics[0].point(models.gatemic.anchors.base).distanceTo(point([-0.46, 1.055, 0.14]))).toBeLessThan(1e-5)
  const size = bounds.getSize(new Vector3())
  expect(size.x).toBeCloseTo(w)
  expect(size.z).toBeCloseTo(d)
  const solids = [...level.walls, ...level.obstacles]
  expect(clearAt(solids, x, z)).toBe(false)
  for (const s of [-1, 1]) expect(clearAt(solids, x, z + s * (d / 2 + 0.45))).toBe(true)
  expect(route(level)).toEqual(route({ ...level, obstacles: level.obstacles.filter((o) => o.kind !== 'counter') }))
})

it('hält die sechs Wartungskisten samt Beschlägen in ihren Kollisionsflächen', () => {
  const level = levels[2]
  const crates = record(buildTunnels, level).placements('crate')
  const pads = level.obstacles.filter((o) => o.kind === 'crate')
  expect(crates).toHaveLength(6)
  expect(pads).toHaveLength(crates.length)
  for (const { x, z, w, d } of pads) {
    const box = crates.find(({ point }) => point(models.crate.anchors.floor).distanceTo(new Vector3(x, 0, z)) < 1e-6)
    assert.isDefined(box)
    const { min, max } = box.bounds
    expect(min.y).toBeCloseTo(0)
    expect(Math.max(x - min.x, max.x - x)).toBeLessThanOrEqual(w / 2 + 1e-6)
    expect(Math.max(z - min.z, max.z - z)).toBeLessThanOrEqual(d / 2 + 1e-6)
  }
})

it('richtet beide Aktenschränke und alle sechs Einsteckkarten zum Gang aus', () => {
  const level = levels[0]
  const { placements, pictures } = record(buildOffice, level)
  const cabinets = placements('cabinet')
  const pads = level.obstacles.filter((o) => o.kind === 'cabinet')
  expect(cabinets).toHaveLength(2)
  const cartons = placements('archivebox')
  expect(cartons).toHaveLength(1)
  const copyRoom = cabinets.find(({ point }) => point(models.cabinet.anchors.floor).z > 8)!
  expect(cartons[0].yaw).toBe(copyRoom.yaw)
  const boxes = cartons[0].bounds
  const support = copyRoom.bounds
  expect(boxes.min.y).toBeCloseTo(support.max.y, 6)
  for (const axis of ['x', 'z'] as const) {
    expect(boxes.min[axis]).toBeGreaterThan(support.min[axis])
    expect(boxes.max[axis]).toBeLessThan(support.max[axis])
  }
  expect(pads).toHaveLength(2)
  for (const { x, z, yaw, w, d } of pads) {
    const cabinet = cabinets.find(({ point }) => point(models.cabinet.anchors.floor).equals(new Vector3(x, 0, z)))
    assert.isDefined(cabinet)
    expect(cabinet.yaw).toBe(yaw)
    const size = cabinet.bounds.getSize(new Vector3())
    expect(size.x).toBeCloseTo(w)
    expect(size.z).toBeCloseTo(d)
    const front = cabinet.point([0, 0, 0.9])
    expect(clearAt([...level.walls, ...level.obstacles], front.x, front.z)).toBe(true)
    for (const key of ['card1', 'card2', 'card3'] as const) {
      const [u, v, depth] = models.cabinet.anchors[key]
      const insert = cabinet.point([u, v, depth + 0.002])
      const cards = pictures.filter(([, a, b, c]) => insert.distanceTo(new Vector3(a, b, c)) < 1e-6)
      expect(cards).toHaveLength(1)
      expect(cards[0].slice(4, 7)).toEqual([0.248, 0.078, yaw])
    }
  }
})

it('montiert die Pumpensteuerung bündig zwischen den Rohrleitungen innerhalb des Wandabstands', () => {
  const level = levels[2]
  const { placements, tubes } = record(buildTunnels, level, true)
  const controls = placements('controller')
  expect(controls).toHaveLength(1)
  const { bounds, point, yaw } = controls[0]
  const wall = level.walls.find((w) => w.z === 10 && w.x - w.w / 2 <= bounds.min.x && w.x + w.w / 2 >= bounds.max.x)
  assert.isDefined(wall)
  expect(yaw).toBe(0)
  expect(bounds.min.z).toBeCloseTo(wall.z + wall.d / 2, 6)
  expect(bounds.max.z - bounds.min.z).toBeLessThan(RADIUS)
  const face = point(models.controller.anchors.nameplate)
  expect(clearAt([...level.walls, ...level.obstacles], face.x, face.z + 0.5)).toBe(true)
  const column = bounds.clone()
  column.min.y = 0
  column.max.y = level.ceiling
  const pipes = tubes.map(([geometry]) => {
    geometry.computeBoundingBox()
    return geometry.boundingBox!
  }).filter((box) => column.intersectsBox(box))
  expect(pipes.some((box) => box.max.y < bounds.min.y)).toBe(true)
  expect(pipes.some((box) => box.min.y > bounds.max.y)).toBe(true)
  expect(pipes.every((box) => !box.intersectsBox(bounds))).toBe(true)
})

it('stellt den Kontrollturm maßstäblich an den gegenüberliegenden Rand des Vorfelds', () => {
  const level = levels[1]
  const { placements, scene } = record(buildAirport, level)
  const towers = placements('tower')
  expect(towers).toHaveLength(1)
  const apron = scene.getObjectByName('apron')
  assert.isDefined(apron)
  const ground = new Box3().setFromObject(apron).expandByScalar(1e-6)
  const { point, bounds } = towers[0]
  const { floor, platform, cabin, light, doorBottom, doorTop } = models.tower.anchors
  expect(ground.containsPoint(point(floor))).toBe(true)
  expect(bounds.min.x).toBeGreaterThan(level.width + 30)
  expect(bounds.max.x).toBeLessThan(ground.max.x)
  expect(point(floor).x - level.width).toBeCloseTo(39)
  expect(bounds.min.y).toBeCloseTo(ground.min.y)
  expect(point(doorTop).y - point(doorBottom).y).toBeCloseTo(2, 2)
  expect(point(platform).y).toBeGreaterThan(2 * level.ceiling)
  expect(point(cabin).y).toBeGreaterThan(point(platform).y)
  expect(point(light).y).toBeGreaterThan(point(cabin).y)
  expect(bounds.max.y - point(light).y).toBeCloseTo(0.252)
})

it('lässt die 18 Rollcontainer unter den Tischzargen frei und richtet die Griffe zu den Stühlen aus', async () => {
  const level = levels[0]
  const { placements } = record(buildOffice, level)
  const bytes = await readFile('public/' + models.desk.file)
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  scene.updateMatrixWorld()
  const tables = placements('desk')
  const units = placements('pedestal')
  const chairs = placements('chair')
  expect(units).toHaveLength(18)
  for (const { x, z, w, d } of level.obstacles.filter((o) => o.kind === 'desk')) {
    const pair = units.filter(({ bounds: { min, max } }) =>
      min.x > x - w / 2 && max.x < x + w / 2 && min.z > z - d / 2 && max.z < z + d / 2)
    expect(pair).toHaveLength(2)
    const table = tables.find(t => t.point(models.desk.anchors.floor).distanceTo(new Vector3(x, 0, z)) < 1e-6)
    assert.isDefined(table)
    const local = table.matrix.clone().invert()
    for (const { bounds, point } of pair) {
      expect(bounds.min.y).toBeCloseTo(0)
      // Cast from below. A drawer intersecting the cable tray would otherwise
      // start inside it and miss the underside at the back two corners.
      for (const u of [.01, .5, .99]) for (const v of [.01, .5, .99]) {
        const origin = new Vector3().lerpVectors(bounds.min,bounds.max,u).setY(0)
        origin.z = bounds.min.z + v * (bounds.max.z - bounds.min.z)
        const [hit] = new Raycaster(origin.applyMatrix4(local), new Vector3(0,1,0)).intersectObject(scene)
        assert.isDefined(hit)
        expect(hit.distance - bounds.max.y).toBeGreaterThan(.04)
      }
      expect(point(models.pedestal.anchors.lock).z).toBeLessThan(z - 0.25)
      expect(chairs.some((chair) => chair.bounds.intersectsBox(bounds))).toBe(false)
    }
    expect(pair[0].bounds.intersectsBox(pair[1].bounds)).toBe(false)
  }
})

it('erfasst die drei Gepäckwagen in einem Kartenhindernis und lässt die Route und beide Enden frei', () => {
  const level = levels[1]
  const carts = record(buildAirport, level).placements('cart')
  const obstacles = level.obstacles.filter((o) => o.kind === 'cart')
  expect(carts).toHaveLength(3)
  expect(obstacles).toHaveLength(1)
  const bay = obstacles[0]
  const group = new Box3()
  for (const { bounds, point } of carts) {
    group.union(bounds)
    expect(bounds.min.y).toBeCloseTo(0)
    expect(point(models.cart.anchors.handle).z).toBeLessThan(point(models.cart.anchors.nose).z)
  }
  expect(group.min.x).toBeCloseTo(bay.x - bay.w / 2)
  expect(group.max.x).toBeCloseTo(bay.x + bay.w / 2)
  expect(group.min.z).toBeCloseTo(bay.z - bay.d / 2)
  expect(group.max.z).toBeCloseTo(bay.z + bay.d / 2)
  const solids = [...level.walls, ...level.obstacles]
  expect(clearAt(solids, bay.x, bay.z)).toBe(false)
  for (const s of [-1, 1]) expect(clearAt(solids, bay.x, bay.z + s * (bay.d / 2 + 0.4))).toBe(true)
  expect(route(level)).toEqual(route({ ...level, obstacles: level.obstacles.filter((o) => o.kind !== 'cart') }))
})

it('setzt jeden begehbaren Rost bündig über genau einen Bodenausschnitt', () => {
  const level = levels[2]
  const { placements, planes } = record(buildTunnels, level)
  const grates = placements('drain')
  expect(grates).toHaveLength(3)
  expect(planes.find((args) => args[8] === 'wet')?.[11]).toEqual(drains)
  expect(grates).toHaveLength(drains.length)
  const solids = [...level.walls, ...level.obstacles]
  for (const { x, z, w, d } of drains) {
    const grate = grates.find(({ point }) => point(models.drain.anchors.floor).equals(new Vector3(x, 0, z)))
    assert.isDefined(grate)
    const { min, max } = grate.bounds
    expect(max.y).toBeCloseTo(0.002, 5)
    expect(min.y).toBeLessThan(-0.1)
    expect(max.x - min.x).toBeCloseTo(w + 0.02)
    expect(max.z - min.z).toBeCloseTo(d + 0.02)
    for (const a of [min.x, x, max.x])
      for (const b of [min.z, z, max.z]) expect(clearAt(solids, a, b)).toBe(true)
  }
})

it('hält die beschriftete Papierablage an der Wand links vom Kopierer', () => {
  const level = levels[0]
  const { placements, labels } = record(buildOffice, level)
  const [rack] = placements('tray')
  const [copier] = placements('copier')
  const { min, max } = rack.bounds
  const wall = level.walls.find(({ x, z, w, d }) =>
    x - w / 2 <= min.x && max.x <= x + w / 2 && Math.abs(z + d / 2 - min.z) < 1e-5)
  assert.isDefined(wall)
  expect(max.x).toBeLessThan(copier.bounds.min.x)
  expect(max.z - min.z).toBeLessThan(Math.min(0.2, RADIUS))
  for (const side of ['left', 'right'] as const) {
    const label = labels.find(([text]) => text === (side === 'left' ? 'Vorlagen' : 'Kopien'))
    assert.isDefined(label)
    const p = rack.point(models.tray.anchors[side])
    expect([label[1], label[2]]).toEqual([p.x, p.y])
    expect(label[3] - p.z).toBeCloseTo(0.001, 5)
  }
})

it('setzt die Zarge an die Schachtwand und erhält den Lichtausschnitt', () => {
  const level = levels[2]
  const { placements, scene } = record(buildTunnels, level)
  const [frame] = placements('shaft')
  const { min, max } = frame.bounds
  expect(level.walls.some(({ x, z, w, d }) => Math.abs(x - w / 2 - max.x) < 1e-5 &&
    z - d / 2 <= min.z && z + d / 2 >= max.z)).toBe(true)
  expect(max.y).toBeLessThan(level.ceiling)
  const { first, last, light } = models.shaft.anchors
  expect(frame.point(first).z).toBeCloseTo(23.45, 5)
  expect(frame.point(last).z - frame.point(first).z).toBeCloseTo(14 * 0.162, 5)
  const source = scene.getObjectByName('shaft-light')
  assert.isDefined(source)
  expect(frame.point(light).distanceTo(source.position)).toBeLessThan(1e-5)
})

it('stellt die neun Trennwandrahmen auf den Boden und die Klemmbacken auf die Tischplatten', () => {
  const level = levels[0]
  const { placements } = record(buildOffice, level)
  const frames = placements('partition')
  const tables = placements('desk')
  const anchors = models.partition.anchors
  expect(frames).toHaveLength(9)
  for (const desk of level.obstacles.filter((o) => o.kind === 'desk')) {
    const { x, z } = desk
    const table = tables.find(t => t.point(models.desk.anchors.floor).distanceTo(new Vector3(x,0,z)) < 1e-6)
    assert.isDefined(table)
    const surface = worktop(table)
    const frame = frames.find(({ point }) => point(anchors.floor).distanceTo(new Vector3(x, 0, z + 0.53)) < 1e-5)
    assert.isDefined(frame)
    expect(frame.bounds.min.y).toBeCloseTo(0, 5)
    expect(frame.bounds.max.y).toBeCloseTo(1.4, 5)
    expect(frame.bounds.max.z - z).toBeLessThan(desk.d / 2 + 0.01)
    for (const side of ['left', 'center', 'right'] as const) {
      const clamp = frame.point(anchors[side])
      expect(surface.containsPoint(clamp)).toBe(true)
    }
  }
})

it('befestigt B2 bis B4 an der Wand und hält die Beschriftung aus dem Gang frei', () => {
  const level = levels[1]
  const { placements, pictures, boxes } = record(buildAirport, level)
  const signs = placements('gateplate').sort((a, b) => a.bounds.min.z - b.bounds.min.z)
  expect(signs).toHaveLength(3)
  expect(placements('sign')).toHaveLength(8)
  const anchors = models.gateplate.anchors
  const fascia = boxes.find(([x, , , , , d]) => x === 15 && d === level.depth)
  assert.isDefined(fascia)
  // B2 from the closed counter and the main aisle, B3 between the seats, B4 at the entrance.
  const eyes = [[[19.27, 15.1], [20.85, 18]], [[20.85, 23.5]], [[19.9, 36.98]]]
  const pillars = level.obstacles.filter((o) => o.kind === 'pillar')
  const radius = models.pillar.collision[0].size[0] / 2
  for (const [i, { bounds: { min, max }, point, yaw }] of signs.entries()) {
    expect(yaw).toBeCloseTo(Math.PI / 2)
    expect(level.walls.some(({ x, z, w, d }) => Math.abs(x + w / 2 - min.x) < 1e-5 &&
      z - d / 2 <= min.z && z + d / 2 >= max.z)).toBe(true)
    expect(max.x - min.x).toBeLessThan(RADIUS)
    expect(max.y).toBeLessThan(fascia[1] - fascia[4] / 2)
    const face = point(anchors.print)
    const print = pictures.find(([, , y, z]) => y === face.y && z === face.z)
    assert.isDefined(print)
    const [, x, , z, w, h, angle] = print
    expect(angle).toBe(yaw)
    expect(x - face.x).toBeCloseTo(0.002, 5)
    expect(w).toBeLessThan(max.z - min.z)
    expect(h).toBeLessThan(max.y - min.y)
    for (const [ex, ez] of eyes[i]) {
      expect(clearAt([...level.walls, ...level.obstacles], ex, ez)).toBe(true)
      for (const edge of [-w / 2, 0, w / 2]) {
        const view = new Line3(new Vector3(ex, 0, ez), new Vector3(x, 0, z + edge))
        for (const p of pillars) {
          const center = new Vector3(p.x, 0, p.z)
          expect(view.closestPointToPoint(center, true, new Vector3()).distanceTo(center)).toBeGreaterThan(radius)
        }
      }
    }
  }
})

it('hängt neun Traversen an die Decke und führt die vier Rohrachsen mittig durch alle Lager', () => {
  const level = levels[2]
  const { placements, tubes } = record(buildTunnels, level, true)
  const frames = placements('traverse')
  expect(frames).toHaveLength(9)
  const pipes = tubes.map(([geometry]) => {
    geometry.computeBoundingBox()
    return geometry.boundingBox!
  }).filter(({ min, max }) => max.z - min.z > 16 && Math.abs(max.x - min.x - 0.25) < 1e-5)
    .sort((a, b) => a.min.x - b.min.x)
  expect(pipes).toHaveLength(4)
  const sleeves = placements('pipesleeve')
  expect(sleeves).toHaveLength(4)
  for (const z of [13.55, 31.45]) {
    const row = sleeves.filter(({ point }) => Math.abs(point(models.pipesleeve.anchors.wall).z - z) < 1e-5)
    expect(row).toHaveLength(2)
    const holes = row.flatMap(({ bounds, point }) => {
      expect(bounds.max.y).toBeCloseTo(level.ceiling, 5)
      expect(bounds.min.y).toBeGreaterThan(level.ceiling - 0.072)
      return [models.pipesleeve.anchors.left, models.pipesleeve.anchors.right].map(point)
    }).sort((a,b) => a.x - b.x)
    for (const [j, hole] of holes.entries()) {
      expect(hole.x).toBeCloseTo(pipes[j].getCenter(new Vector3()).x, 5)
      expect(hole.y).toBeCloseTo(level.ceiling, 5)
      expect(hole.z).toBeCloseTo(z, 5)
    }
  }
  const joints = placements('bellows')
  expect(joints).toHaveLength(1)
  const axis = joints[0].point(models.bellows.anchors.axis)
  const left = frames[4].point(models.traverse.anchors.pipe4)
  const right = frames[5].point(models.traverse.anchors.pipe4)
  expect(axis.distanceTo(left.lerp(right, 0.5))).toBeLessThan(1e-5)
  expect(frames.some((frame) => frame.bounds.intersectsBox(joints[0].bounds))).toBe(false)
  const { ceiling, pipe1, pipe2, pipe3, pipe4 } = models.traverse.anchors
  for (const [i, { bounds, point }] of frames.entries()) {
    expect(point(ceiling).y).toBeCloseTo(level.ceiling, 5)
    expect(bounds.max.y).toBeCloseTo(level.ceiling, 5)
    expect(bounds.min.y).toBeGreaterThan(2.8)
    for (const [j, anchor] of [pipe1, pipe2, pipe3, pipe4].entries()) {
      const center = pipes[j].getCenter(new Vector3()).setZ(14.32 + i * 2.05)
      expect(pipes[j].containsPoint(center)).toBe(true)
      expect(point(anchor).distanceTo(center)).toBeLessThan(1e-5)
    }
  }
})

it('setzt die vier geschlossenen Nebentüren bodenbündig an die beiden Wände und hält die Klinken im Wandabstand', () => {
  const level = levels[0]
  const doors = record(buildOffice, level).placements('sidedoor').sort((a, b) => a.bounds.min.x - b.bounds.min.x)
  expect(doors).toHaveLength(4)
  const { wall, handle, grille } = models.sidedoor.anchors
  for (const [i, { bounds: { min, max }, point, yaw }] of doors.entries()) {
    const pivot = point(wall)
    expect(yaw).toBeCloseTo(Math.PI)
    expect(pivot.x).toBeCloseTo([1.32, 2.6, 16.9, 18.16][i])
    expect(pivot.z).toBeCloseTo(max.z, 5)
    expect(min.y).toBeCloseTo(0, 5)
    expect(level.walls.some(({ x, z, w, d }) => Math.abs(z - d / 2 - max.z) < 1e-5 &&
      x - w / 2 <= min.x && max.x <= x + w / 2)).toBe(true)
    if (i) expect(min.x).toBeGreaterThan(doors[i - 1].bounds.max.x)
    expect(max.z - min.z).toBeLessThan(RADIUS)
    expect(point(handle).z).toBeLessThan(max.z)
    expect(point(handle).y).toBeLessThan(point(grille).y)
    expect(clearAt(level.walls, pivot.x, pivot.z)).toBe(false)
    expect(clearAt([...level.walls, ...level.obstacles], pivot.x, pivot.z - RADIUS)).toBe(true)
  }
})

it('richtet acht Rundstützen an den Kollisionsflächen aus und hält Stützenköpfe und Gate-Tafeln getrennt', () => {
  const level = levels[1]
  const { placements, boxes } = record(buildAirport, level)
  const pillars = placements('pillar')
  const plates = placements('gateplate')
  const bases = level.obstacles.filter((o) => o.kind === 'pillar')
  const { floor, ceiling } = models.pillar.anchors
  const [width, height, depth] = models.pillar.collision[0].size
  expect(pillars).toHaveLength(8)
  expect(bases).toHaveLength(pillars.length)
  expect(height).toBeCloseTo(level.ceiling)
  const fascia = boxes.find(([x, , , , , d]) => x === 15 && d === level.depth)
  assert.isDefined(fascia)
  const lamps = placements('lightstrip')
  expect(lamps).toHaveLength(73)
  for (const { x, z, w, d } of bases) {
    const column = pillars.find(({ point }) => point(floor).distanceTo(new Vector3(x, 0, z)) < 1e-5)
    assert.isDefined(column)
    expect(column.point(ceiling).distanceTo(new Vector3(x, level.ceiling, z))).toBeLessThan(1e-5)
    expect(column.bounds.min.x).toBeGreaterThan(fascia[0] + fascia[3] / 2)
    expect(column.bounds.min.y).toBeCloseTo(0, 5)
    expect(column.bounds.max.y).toBeCloseTo(level.ceiling, 5)
    expect([width, depth]).toEqual([w, d])
    expect(plates.some(({ bounds }) => bounds.intersectsBox(column.bounds))).toBe(false)
    for (const { bounds } of lamps) {
      expect(bounds.distanceToPoint(new Vector3(x, bounds.min.y, z))).toBeGreaterThan(width / 2)
    }
  }
})

it('verbindet die Schlauchhaspel am Abzweig mit dem unteren Rohr und hält Leuchte und Schellen frei', () => {
  const level = levels[2]
  const { placements, tubes } = record(buildTunnels, level, true)
  const reels = placements('hosereel')
  expect(reels).toHaveLength(1)
  const { bounds, point } = reels[0]
  const { wall, inlet, hub } = models.hosereel.anchors
  const mount = point(wall)
  expect(mount.distanceTo(new Vector3(14, 1.8, 13.1))).toBeLessThan(1e-5)
  expect(level.walls.some(({ x, z, w, d }) => Math.abs(z + d / 2 - mount.z) < 1e-5 &&
    x - w / 2 <= bounds.min.x && bounds.max.x <= x + w / 2)).toBe(true)
  expect(bounds.min.z).toBeCloseTo(mount.z, 5)
  expect(bounds.max.z - mount.z).toBeLessThan(RADIUS)
  expect(point(hub).z).toBeGreaterThan(mount.z)
  expect(placements('cage').some((lamp) => bounds.intersectsBox(lamp.bounds))).toBe(false)
  expect(clearAt([...level.walls, ...level.obstacles], mount.x, mount.z + RADIUS)).toBe(true)
  const tap = point(inlet)
  const run = tubes.find(([geo]) => {
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    return box.containsPoint(tap) && box.max.x - box.min.x > 0.5
  })
  assert.isDefined(run)
  const axis = run[0].boundingBox!.getCenter(new Vector3())
  expect(axis.y).toBeCloseTo(tap.y, 5)
  expect(axis.z).toBeCloseTo(tap.z, 5)
  const clamps = placements('pipeclamp').filter(({ point }) => {
    const axis = point(models.pipeclamp.anchors.pipe)
    return Math.abs(tap.y - axis.y) < 1e-5 && Math.abs(tap.z - axis.z) < 1e-5
  })
  expect(clamps.length).toBeGreaterThan(0)
  for (const { bounds } of clamps) expect(bounds.distanceToPoint(tap)).toBeGreaterThan(0.05)
})

it('montiert die Uhr am Sturz von Raum 04 und zeigt die feste Office-Zeit', () => {
  const level = levels[0]
  const { placements, boxes } = record(buildOffice, level)
  const clocks = placements('wallclock')
  expect(clocks).toHaveLength(1)
  const { point, bounds, yaw } = clocks[0]
  const { wall, hour, minute } = models.wallclock.anchors
  const mount = point(wall)
  const lintel = boxes.find(([x, y, z]) => x === 9 && y === 2.72 && z === 13)
  const frame = boxes.find(([x, y, z]) => x === 9 && y === 2.37 && z === 13)
  assert.isDefined(lintel)
  assert.isDefined(frame)
  expect(yaw).toBe(0)
  expect(mount.x).toBe(lintel[0])
  expect(mount.y).toBeCloseTo(2.69)
  expect(bounds.min.z).toBeCloseTo(lintel[2] + lintel[5] / 2, 5)
  expect(bounds.min.y).toBeGreaterThan(frame[1] + frame[4] / 2)
  expect(bounds.max.y).toBeLessThan(level.ceiling)
  const [h, m] = level.time.split(':').map(Number)
  const angle = ([x, y]: number[]) => (Math.atan2(x, y) * 180 / Math.PI + 360) % 360
  expect(angle(hour)).toBeCloseTo((h % 12) * 30 + m / 2, 4)
  expect(angle(minute)).toBeCloseTo(m * 6, 4)
})

it('platziert den Handgepäckrahmen bei B6 samt Schild und lässt die Airport-Route frei', () => {
  const level = levels[1]
  const { placements, pictures } = record(buildAirport, level)
  const frames = placements('sizer')
  const pads = level.obstacles.filter((o) => o.kind === 'sizer')
  expect(frames).toHaveLength(1)
  expect(pads).toHaveLength(1)
  const { x, z, w, d } = pads[0]
  const { point, bounds, yaw } = frames[0]
  expect(point(models.sizer.anchors.floor).toArray()).toEqual([x, 0, z])
  expect(bounds.min.y).toBeCloseTo(0)
  expect(bounds.min.x).toBeCloseTo(x - w / 2)
  expect(bounds.max.x).toBeCloseTo(x + w / 2)
  expect(bounds.min.z).toBeCloseTo(z - d / 2)
  expect(bounds.max.z).toBeCloseTo(z + d / 2)
  const sign = point(models.sizer.anchors.print)
  const print = pictures.find(([, px, py]) => px === sign.x && py === sign.y)
  assert.isDefined(print)
  expect(print[6]).toBe(yaw)
  expect(print[3] - sign.z).toBeCloseTo(0.002, 5)
  const solids = [...level.walls, ...level.obstacles]
  expect(clearAt(solids, x, bounds.max.z + RADIUS - 0.01)).toBe(false)
  expect(clearAt(solids, x, bounds.max.z + RADIUS)).toBe(true)
  expect(route(level)).toEqual(route({ ...level, obstacles: level.obstacles.filter((o) => o.kind !== 'sizer') }))
})

it('setzt alle 198 Schellen an die Wand und zentriert sie auf den geraden Abschnitten des unteren Rohrs', () => {
  const level = levels[2]
  const { placements, tubes, pipes } = record(buildTunnels, level, true)
  const clamps = placements('pipeclamp')
  const { wall, pipe } = models.pipeclamp.anchors
  expect(clamps).toHaveLength(198)
  expect(pipes.some(([, y, , r]) => y === 1.245 && Math.abs(r - 0.085) < 1e-5)).toBe(false)
  const runs = tubes.flatMap(([geo]) => {
    if (geo.type !== 'CylinderGeometry') return []
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    const center = box.getCenter(new Vector3())
    return Math.abs(center.y - 1.245) < 1e-5 ? [{ box, center }] : []
  })
  for (const { point, bounds } of clamps) {
    const mount = point(wall)
    const axis = point(pipe)
    const alongX = Math.abs(mount.x - axis.x) < 1e-5
    const along = alongX ? 'x' : 'z'
    const across = alongX ? 'z' : 'x'
    expect(axis.y).toBeCloseTo(1.245, 5)
    expect(mount.distanceTo(axis)).toBeCloseTo(0.132, 5)
    expect(bounds.max[across] - bounds.min[across]).toBeLessThan(RADIUS)
    expect(runs.some(({ box, center }) =>
      Math.abs(axis[across] - center[across]) < 1e-5 &&
      box.min[along] < bounds.min[along] && box.max[along] > bounds.max[along])).toBe(true)
    const side = Math.sign(axis[across] - mount[across])
    expect(level.walls.some((w) =>
      Math.abs(w[across] + side * (alongX ? w.d : w.w) / 2 - mount[across]) < 1e-5 &&
      Math.abs(w[along] - mount[along]) + models.pipeclamp.dimensions[0] / 2 <= (alongX ? w.w : w.d) / 2)).toBe(true)
  }
})

it('befestigt die Lichtbänder an den Trägern und spiegelt die 52 Leuchtflächen der Haupthalle', () => {
  const level = levels[1]
  const { placements, boxes, scene, lights } = record(buildAirport, level)
  const { light, left, right, mountL, mountR } = models.lightstrip.anchors
  const rails = boxes.filter(([, y, , , h]) => y === 6.59 && h === 0.094)
  const reflections = scene.children.flatMap((mesh) => {
    if (!(mesh instanceof InstancedMesh) || mesh.name !== 'strip-reflections') return []
    return Array.from({ length: mesh.count }, (_, i) => {
      const m = new Matrix4()
      mesh.getMatrixAt(i, m)
      // The soft halo occupies the outer 32 pixels at each end of the texture.
      return { position: new Vector3().setFromMatrixPosition(m), length: mesh.geometry.parameters.width * 448 / 512 }
    })
  })
  expect(reflections).toHaveLength(52)
  const strips = placements('lightstrip').filter(s => s.bounds.min.x > 15)
  const sources = lights.lamps.filter(l => l.stripHalf && l.x > 15)
  expect(sources).toHaveLength(52)
  expect(strips).toHaveLength(52)
  const lengths = strips.map(({ point }) => point(left).distanceTo(point(right)))
  expect(lengths.filter((n) => Math.abs(n - 2.88) < 1e-5)).toHaveLength(48)
  expect(lengths.filter((n) => Math.abs(n - 1.8) < 1e-5)).toHaveLength(4)
  for (const [i, { point, bounds }] of strips.entries()) {
    const center = point(light)
    expect(center.y).toBeCloseTo(6.4515, 5)
    const source = sources.findIndex(l => center.distanceTo(new Vector3(l.x, l.y, l.z)) < 1e-5)
    expect(source).toBeGreaterThanOrEqual(0)
    expect(sources.splice(source, 1)[0].stripHalf).toBeCloseTo(lengths[i] / 2, 5)
    expect(bounds.max.x).toBeLessThan(level.width - 0.19)
    for (const anchor of [mountL, mountR]) {
      const foot = point(anchor)
      expect(rails.some(([x, y, z, w, h, d]) => Math.abs(y - h / 2 - foot.y) < 1e-5 &&
        Math.abs(foot.x - x) + 0.065 <= w / 2 && Math.abs(foot.z - z) + 0.09 <= d / 2)).toBe(true)
    }
    const mirror = new Vector3(2 * level.width - center.x, center.y, center.z)
    const match = reflections.findIndex(({ position }) => position.distanceTo(mirror) < 1e-5)
    expect(match).toBeGreaterThanOrEqual(0)
    expect(reflections.splice(match, 1)[0].length).toBeCloseTo(lengths[i], 5)
  }
})

it('montiert die 21 kürzeren Blender-Lichtbänder am Transferflügel ohne Wand- oder Schildkontakt', () => {
  const level = levels[1]
  const { placements, planes, boxes, lights } = record(buildAirport,level)
  const strips = placements('lightstrip').filter(s => s.bounds.max.x < 15)
  const ceiling = planes.find(([, y, , , , , pitch]) => y === 3.82 && pitch === Math.PI/2)
  assert.isDefined(ceiling)
  const [x,y,z,w,d] = ceiling
  const surface = new Box3().setFromCenterAndSize(new Vector3(x,y,z),new Vector3(w,.00002,d))
  const signs = placements('sign')
  const { light, mountL, mountR } = models.lightstrip.anchors
  const sources = lights.lamps.filter(l => l.stripHalf && l.x < 15)
  expect(sources).toHaveLength(21)
  expect(strips).toHaveLength(21)
  expect(boxes.some(([, , , width]) => width === 2.68)).toBe(false)
  for (const { bounds, point } of strips) {
    expect(bounds.max.x-bounds.min.x).toBeCloseTo(2.68,5)
    expect(bounds.max.y).toBeCloseTo(y,5)
    for (const mount of [mountL,mountR]) expect(surface.containsPoint(point(mount))).toBe(true)
    const p = point(light)
    const index = sources.findIndex(l => Math.hypot(l.x-p.x,l.y-p.y,l.z-p.z)<1e-5)
    expect(index).toBeGreaterThanOrEqual(0)
    sources.splice(index,1)
    expect(signs.some(s => s.bounds.intersectsBox(bounds))).toBe(false)
    for (const wall of level.walls) {
      expect(bounds.min.x >= wall.x+wall.w/2 || bounds.max.x <= wall.x-wall.w/2 ||
        bounds.min.z >= wall.z+wall.d/2 || bounds.max.z <= wall.z-wall.d/2).toBe(true)
    }
  }
})

it('legt zehn Schreibblöcke vollständig auf die Tischplatten und hält Mäuse und Becher frei', () => {
  const { placements } = record(buildOffice, levels[0])
  const pads = placements('notepad')
  const tops = placements('desk').map(worktop)
  const mice = placements('workstation').map(({ point }) =>
    new Box3().setFromCenterAndSize(point(models.workstation.anchors.mouse), new Vector3(0.068, 0.084, 0.116)))
  const cups = placements('mug').map(({ bounds }) => bounds)
  expect(pads).toHaveLength(10)
  expect(cups).toHaveLength(8)
  for (const { bounds } of pads) {
    expect(tops.some(top => supported(top,bounds))).toBe(true)
    expect([...mice, ...cups].some((other) => bounds.intersectsBox(other))).toBe(false)
  }
})

it('fasst vier Mauerenden mit Kantenschutz ein und hält Rohrbögen und Durchgänge frei', () => {
  const level = levels[2]
  const { placements, tubes } = record(buildTunnels, level, true)
  const guards = placements('cornerguard')
  const { wall, face } = models.cornerguard.anchors
  const runs = tubes.map(([geometry]) => {
    geometry.computeBoundingBox()
    return geometry.boundingBox!
  })
  expect(guards).toHaveLength(4)
  for (const { bounds, point } of guards) {
    const center = point(wall)
    const dir = Math.sign(point(face).z - center.z)
    expect(level.walls.some(({ x, z, w, d }) => x === center.x && w === 0.2 &&
      Math.abs(z + dir * d / 2 - center.z) < 1e-5)).toBe(true)
    expect(bounds.min.y).toBeCloseTo(0.34, 5)
    expect(bounds.max.y).toBeCloseTo(1.1, 5)
    expect(runs.some((pipe) => pipe.intersectsBox(bounds))).toBe(false)
    expect(clearAt([...level.walls, ...level.obstacles], center.x, center.z + dir * RADIUS)).toBe(true)
  }
  expect(guards[1].bounds.min.z - guards[0].bounds.max.z).toBeCloseTo(2.608, 4)
  expect(guards[3].bounds.min.z - guards[2].bounds.max.z).toBeCloseTo(2.708, 4)
})

it('stellt acht Keramikbecher auf die Tische und dreht die Henkel vom Mausbereich weg', () => {
  const { placements } = record(buildOffice, levels[0])
  const tops = placements('desk').map(worktop)
  const cups = placements('mug')
  const stations = placements('workstation')
  const { tabletop, handle } = models.mug.anchors
  expect(cups).toHaveLength(8)
  expect(new Set(cups.map(({ yaw }) => yaw)).size).toBeGreaterThan(1)
  for (const { bounds, point } of cups) {
    const center = point(tabletop)
    const station = stations.find(({ point }) =>
      point([0.43, 0, 0.17]).distanceTo(center) < 1e-5)
    assert.isDefined(station)
    const mouse = station.point(models.workstation.anchors.mouse)
    expect(point(handle).x).toBeLessThan(center.x)
    expect(center.x + 0.046).toBeLessThan(mouse.x - 0.034 - 0.07)
    expect(tops.some(top => supported(top,bounds))).toBe(true)
  }
  expect(new Set(cups.map(({ point }) => point(tabletop).toArray().join(','))).size).toBe(8)
})

it('parkt den Gepäckschlepper auf allen vier Reifen zwischen den Vorfeldleuchten', () => {
  const level = levels[1]
  const { placements, pipes, scene } = record(buildAirport, level)
  const vehicles = placements('tug')
  expect(vehicles).toHaveLength(1)
  const { bounds, point } = vehicles[0]
  const { floor, frontL, frontR, rearL, rearR, hitch, nose } = models.tug.anchors
  const apron = scene.getObjectByName('apron')
  const shadow = scene.getObjectByName('tug-shadow')
  assert.isDefined(apron)
  assert.isDefined(shadow)
  const ground = new Box3().setFromObject(apron).expandByScalar(1e-5)
  expect(point(floor).toArray()).toEqual([39.5, -0.7, 25])
  expect(point(hitch).x).toBeCloseTo(point(nose).x, 5)
  expect(bounds.min.y).toBeCloseTo(apron.position.y, 5)
  expect(shadow.position.distanceTo(point(floor))).toBeLessThan(0.005)
  for (const wheel of [frontL, frontR, rearL, rearR]) expect(ground.containsPoint(point(wheel))).toBe(true)
  const lamps = pipes.filter(([, y, , r]) => y === -0.698 && r === 0.137)
  expect(lamps.length).toBeGreaterThan(0)
  for (const [x, y, z, r] of lamps) expect(bounds.distanceToPoint(new Vector3(x, y, z))).toBeGreaterThan(r)
  expect(placements('tower')[0].bounds.intersectsBox(bounds)).toBe(false)
})

it('ersetzt zwei Fensterbänke durch Ladeplätze und erhält die Sitzreihen', () => {
  const level = levels[1]
  const { placements } = record(buildAirport, level)
  const charging = placements('chargebench')
  const rows = [...placements('bench'), ...charging]
  const slots = level.obstacles.filter((o) => o.kind === 'bench')
  expect(rows).toHaveLength(slots.length)
  expect(models.chargebench.collision).toEqual(models.bench.collision)
  expect(models.chargebench.min).toEqual(models.bench.min)
  expect(models.chargebench.max).toEqual(models.bench.max)
  const { floor, tray } = models.chargebench.anchors
  expect(charging.map(({ point }) => point(floor).toArray())).toEqual([[27.06, 0, 15.85], [27.06, 0, 29.85]])
  for (const { x, z, yaw } of slots) {
    const origin = new Vector3(x, 0, z)
    expect(rows.filter((r) => r.yaw === yaw && r.point(floor).distanceTo(origin) < 1e-5)).toHaveLength(1)
  }
  for (const { point, bounds } of charging) {
    const pad = point(tray)
    expect(pad.z).toBeLessThan(point(floor).z)
    expect(bounds.min.y).toBeCloseTo(0, 6)
    expect(clearAt([...level.walls, ...level.obstacles], pad.x, pad.z - 0.8)).toBe(true)
  }
})

it('kuppelt einen Gepäckanhänger mit freier Zugöse an und hält alle vier Reifen auf dem Vorfeld', async () => {
  const { placements, scene, pipes } = record(buildAirport, levels[1])
  const trailers = placements('trailer')
  expect(trailers).toHaveLength(1)
  const [cart] = trailers
  const [tug] = placements('tug')
  const { floor, frontL, frontR, rearL, rearR, hitch } = models.trailer.anchors
  const pin = tug.point(models.tug.anchors.hitch)
  expect(cart.point(hitch).distanceTo(pin)).toBeLessThan(1e-6)
  expect(cart.point(floor).z).toBeLessThan(pin.z)
  expect(cart.yaw).toBe(tug.yaw)

  const apron = scene.getObjectByName('apron')
  const shadow = scene.getObjectByName('tug-shadow')
  assert.isDefined(apron)
  assert.isDefined(shadow)
  const ground = new Box3().setFromObject(apron).expandByScalar(1e-5)
  const patch = new Box3().setFromObject(shadow).expandByScalar(.005)
  for (const wheel of [frontL, frontR, rearL, rearR]) {
    expect(ground.containsPoint(cart.point(wheel))).toBe(true)
    expect(patch.containsPoint(cart.point(wheel))).toBe(true)
  }
  for (const [x, y, z, r] of pipes.filter(([, y, , r]) => y === -.698 && r === .137))
    expect(cart.bounds.distanceToPoint(new Vector3(x, y, z))).toBeGreaterThan(r)

  // Measure clearance at the pin and between the clevis plates. The boxes
  // intentionally overlap here because the pin passes through the draw eye.
  const load = async (id: 'tug' | 'trailer', pose: Placement) => {
    const bytes = await readFile('public/' + models[id].file)
    const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
    scene.applyMatrix4(pose.matrix)
    scene.updateMatrixWorld()
    return scene
  }
  const tractor = await load('tug', tug)
  const trailer = await load('trailer', cart)
  for (const side of [-1, 1]) {
    const inward = new Raycaster(pin.clone().add(new Vector3(side * .08, 0, 0)), new Vector3(-side, 0, 0))
    const outward = new Raycaster(pin, new Vector3(side, 0, 0))
    const pinRadius = .08 - inward.intersectObject(tractor)[0].distance
    const bore = outward.intersectObject(trailer)[0].distance
    expect(bore - pinRadius).toBeGreaterThan(.005)
    expect(bore - pinRadius).toBeLessThan(.01)

    // At 50 mm from the pin axis the ring lies between both jaws.
    const rim = pin.clone().add(new Vector3(.05, 0, 0))
    const jaw = new Raycaster(rim, new Vector3(0, side, 0))
    const eye = new Raycaster(rim.clone().add(new Vector3(0, side * .08, 0)), new Vector3(0, -side, 0))
    const halfThickness = .08 - eye.intersectObject(trailer)[0].distance
    expect(jaw.intersectObject(tractor)[0].distance - halfThickness).toBeGreaterThan(.02)
  }
})

it('befestigt die Kondensatleitung an der Traverse und richtet beide Auslässe auf das Wasser aus', () => {
  const level = levels[2]
  const { placements } = record(buildTunnels, level, true)
  const lines = placements('condensate')
  expect(lines).toHaveLength(1)
  const { point, bounds } = lines[0]
  const { inlet, mountA, mountB, dropA, dropB } = models.condensate.anchors
  expect(point(inlet).y).toBeCloseTo(level.ceiling, 5)
  expect(bounds.min.y).toBeGreaterThan(2.7)
  const rail = placements('traverse').find(({ point: local }) =>
    local(mountA).distanceTo(point(mountA)) < 1e-5 && local(mountB).distanceTo(point(mountB)) < 1e-5)
  assert.isDefined(rail)
  for (const [i, tip] of [dropA, dropB].entries()) {
    const [x, z] = outlets[i]
    expect(point(tip).distanceTo(new Vector3(x, bounds.min.y, z))).toBeLessThan(1e-5)
    expect(Math.hypot((x - 20.3) / 1.04, (z - 24.93) / 1.25)).toBeLessThan(1)
  }
})

it('setzt Pinnwand und geschlossenen Kiosk im Klassiker flach auf durchgehende Wände', () => {
  for (const [i, build, model, height] of [
    [0, buildOffice, 'pinboard', 1.52],
    [1, buildAirport, 'kiosk', 1.725],
  ] as const) {
    const level = levels[i]
    const objects = record(build, level).placements(model)
    expect(objects).toHaveLength(1)
    const [{ bounds, point, yaw }] = objects
    const anchor = point(models[model].anchors.wall)
    expect(anchor.y).toBeCloseTo(height, 5)
    expect(yaw).toBeCloseTo(Math.PI / 2, 5)
    expect(bounds.min.x).toBeCloseTo(anchor.x, 5)
    expect(bounds.max.x - anchor.x).toBeLessThan(0.101)
    expect(level.walls.some((w) =>
      Math.abs(w.x + w.w / 2 - anchor.x) < 1e-5 &&
      w.z - w.d / 2 <= bounds.min.z && w.z + w.d / 2 >= bounds.max.z
    )).toBe(true)
    vi.restoreAllMocks()
  }
})

it('stellt fünf Tischtelefone mittig zwischen den Arbeitsplätzen auf getrennte Doppeltische', () => {
  const { placements } = record(buildOffice, levels[0])
  const phones = placements('phone')
  const tables = placements('desk')
  const nearby = [...placements('workstation'), ...placements('partition'), ...placements('notepad'), ...placements('mug')]
  const { tabletop, frontL, frontR, rearL, rearR } = models.phone.anchors
  const used = new Set<Placement>()
  expect(phones).toHaveLength(5)
  for (const { bounds, point, yaw } of phones) {
    const table = tables.find((desk) => supported(worktop(desk), bounds))
    assert.isDefined(table)
    used.add(table)
    expect(yaw).toBe(table.yaw)
    expect(point(tabletop).distanceTo(table.point([0, 0.79, 0.12]))).toBeLessThan(1e-5)
    const surface = worktop(table)
    for (const foot of [frontL, frontR, rearL, rearR]) expect(surface.containsPoint(point(foot))).toBe(true)
    expect(nearby.some((item) => bounds.intersectsBox(item.bounds))).toBe(false)
  }
  expect(used.size).toBe(phones.length)
})

it('setzt die Abluftgitter bündig auf geschlossene Wandstücke zwischen den Leitungen', () => {
  const level = levels[2]
  const { placements } = record(buildTunnels, level, true)
  const grilles = placements('grille')
  expect(grilles).toHaveLength(3)
  for (const { bounds, point, yaw } of grilles) {
    const p = point(models.grille.anchors.wall)
    expect(p.y).toBeCloseTo(1.95, 5)
    expect(level.walls.some(({ x, z, w, d }) => w < d
      ? Math.abs(x + Math.sin(yaw) * w / 2 - p.x) < 1e-5 && Math.abs(z - p.z) + 0.55 <= d / 2
      : Math.abs(z + Math.cos(yaw) * d / 2 - p.z) < 1e-5 && Math.abs(x - p.x) + 0.55 <= w / 2
    )).toBe(true)
    for (const type of ['cage', 'controller', 'pipeclamp', 'hosereel', 'pump'] as const) {
      for (const other of placements(type)) expect(bounds.intersectsBox(other.bounds)).toBe(false)
    }
  }
})

it('montiert die Verteilerkästen mit beiden Rohrdurchführungen auf derselben Wand', () => {
  const level = levels[2]
  const { placements } = record(buildTunnels, level, true)
  const boxes = placements('junctionbox')
  const { wall, left, right } = models.junctionbox.anchors
  const nearby = (['cage', 'controller', 'pipeclamp', 'grille', 'valve', 'hosereel', 'pump'] as const)
    .flatMap((key) => placements(key))
  expect(boxes).toHaveLength(4)
  for (const { bounds, point, yaw } of boxes) {
    expect(point(wall).y).toBeCloseTo(1.55, 5)
    expect(bounds.min.y).toBeGreaterThan(1.245 + 0.069)
    expect(bounds.max.y).toBeLessThan(2.445 - 0.052)
    expect(nearby.some((item) => item.bounds.intersectsBox(bounds))).toBe(false)
    expect(level.walls.some(({ x, z, w, d }) => [wall, left, right].every((anchor) => {
      const p = point(anchor)
      const vertical = w < d
      return vertical
        ? Math.abs(x + Math.sin(yaw) * w / 2 - p.x) < 1e-5 && Math.abs(z - p.z) + 0.04 <= d / 2
        : Math.abs(z + Math.cos(yaw) * d / 2 - p.z) < 1e-5 && Math.abs(x - p.x) + 0.04 <= w / 2
    }))).toBe(true)
  }
})

it('hält fünf Abluftgitter bündig im Büroraster und alle Leuchtflächen frei', () => {
  const level = levels[0]
  const { placements } = record(buildOffice, level)
  const vents = placements('ceilingvent')
  expect(vents).toHaveLength(5)
  for (const { bounds, point } of vents) {
    const p = point(models.ceilingvent.anchors.ceiling)
    expect(bounds.max.y).toBeCloseTo(level.ceiling, 6)
    for (const a of [p.x, p.z]) expect(a / 0.625 % 1).toBeCloseTo(0.5, 6)
    for (const lamp of placements('panel')) expect(bounds.intersectsBox(lamp.bounds)).toBe(false)
  }
})

it('lässt zwischen der Garderobe im Office-Klassiker und dem nächsten Türrahmen 20 cm frei', () => {
  const { placements } = record(buildOffice, levels[0])
  const racks = placements('coatrack')
  expect(racks).toHaveLength(1)
  const rack = racks[0]
  const doors = placements('sidedoor')
  expect(rack.yaw).toBe(Math.PI)
  expect(rack.bounds.max.z).toBeCloseTo(12.9)
  const frame = doors.find((d) => Math.abs(d.point(models.sidedoor.anchors.wall).x - 2.6) < 1e-5)!
  expect(rack.bounds.max.z).toBeCloseTo(frame.bounds.max.z, 5)
  expect(rack.bounds.min.x - frame.bounds.max.x).toBeCloseTo(0.2, 5)
})

it('hält die beiden Blechschilder im Tunnels-Klassiker frei von Rohr und Leuchte', () => {
  const { placements, labels } = record(buildTunnels, levels[2])
  const signs = placements('pumpsign')
  expect(signs.map((s) => s.variant).sort()).toEqual(['classic/02', 'classic/03'])
  expect(labels.some(([label]) => /PUMPEN|P – 03/.test(label))).toBe(false)
  for (const { bounds, yaw } of signs) {
    const lamp = placements('cage').find((l) => {
      const wall = l.point(models.cage.anchors.wall)
      return yaw === l.yaw && wall.x >= bounds.min.x - 1e-5 && wall.x <= bounds.max.x + 1e-5 &&
        wall.z >= bounds.min.z - 1e-5 && wall.z <= bounds.max.z + 1e-5
    })
    assert.isDefined(lamp)
    expect(lamp.bounds.min.y - bounds.max.y).toBeCloseTo(0.09, 5)
    expect(bounds.min.y).toBeGreaterThan(1.245 + 0.069)
  }
})

it('lässt im Office-Klassiker drei Lampenfüße frei von Trennwandklemmen und Telefonen', () => {
  const { placements } = record(buildOffice, levels[0])
  const lamps = placements('tasklamp')
  const tables = placements('desk')
  const nearby = [...placements('partition'), ...placements('phone'), ...placements('workstation')]
  expect(lamps).toHaveLength(3)
  for (const { bounds, point, yaw } of lamps) {
    const table = tables.find((desk) => supported(worktop(desk), bounds))
    assert.isDefined(table)
    expect(yaw).toBe(table.yaw)
    expect(point(models.tasklamp.anchors.tabletop).distanceTo(table.point([0, 0.79, -0.215]))).toBeLessThan(1e-5)
    expect(nearby.some((item) => bounds.intersectsBox(item.bounds))).toBe(false)
  }
})

it('montiert die Stechuhr im Klassiker am östlichen Türpaar mit freiem Kartenfach', () => {
  const { placements } = record(buildOffice, levels[0])
  const clocks = placements('timeclock')
  expect(clocks).toHaveLength(1)
  const clock = clocks[0]
  const door = placements('sidedoor').find((d) => Math.abs(d.point(models.sidedoor.anchors.wall).x - 16.9) < 1e-5)!
  expect(clock.yaw).toBe(door.yaw)
  expect(clock.bounds.max.z).toBeCloseTo(door.bounds.max.z, 5)
  expect(door.bounds.min.x - clock.bounds.max.x).toBeCloseTo(0.18, 5)
  expect(clock.bounds.min.y).toBeCloseTo(1.16, 5)
  expect(placements('coatrack')[0].bounds.intersectsBox(clock.bounds)).toBe(false)
})

it('stellt die Fluggasttreppe im Klassiker mit acht Auflagepunkten zwischen die Bodenleuchten', () => {
  const { placements, scene, pipes } = record(buildAirport, levels[1])
  const stairs = placements('airstairs')
  expect(stairs).toHaveLength(1)
  const { bounds, point } = stairs[0]
  const ground = new Box3().setFromObject(scene.getObjectByName('apron')!).expandByScalar(1e-5)
  const anchors = models.airstairs.anchors
  expect(point(anchors.floor).toArray()).toEqual([43.7, -0.7, 33])
  for (const id of ['frontL', 'frontR', 'rearL', 'rearR', 'footFL', 'footFR', 'footRL', 'footRR'] as const)
    expect(ground.containsPoint(point(anchors[id]))).toBe(true)
  for (const [x, y, z, radius] of pipes.filter(([, y, , r]) => y === -0.698 && r === 0.137))
    expect(bounds.distanceToPoint(new Vector3(x, y, z))).toBeGreaterThan(radius)
  for (const type of ['tug', 'trailer', 'tower'] as const)
    expect(placements(type)[0].bounds.intersectsBox(bounds)).toBe(false)
})
