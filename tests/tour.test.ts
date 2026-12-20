import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CampaignLevel, Catalog } from '../src/campaign'
import { levels, random } from '../src/levels'
import { clearAt, Game } from '../src/sim'
import { CameraTour } from '../src/tour'
import type { Level, Pose } from '../src/types'

const catalog: Catalog = JSON.parse(readFileSync('public/levels/index.json', 'utf8'))
const maps: Level[] = [
  ...levels,
  ...catalog.levels.map(({ file }): CampaignLevel => JSON.parse(readFileSync('public' + file, 'utf8'))),
]

function exercise(level: Level, initial: Pose, seconds: number) {
  const snapshot = { ...initial }
  const camera = new CameraTour(level, initial, random(level.seed))
  const p = camera.pose
  expect(p).toEqual(initial)
  expect(p).not.toBe(initial)
  const boxes = [...level.walls, ...level.obstacles]
  const gate = level.campaign?.trigger ?? { x: level.exit.x, z: level.exit.z - 0.2, w: 2.42, d: 0.4 }
  const cell = level.campaign?.rooms[0].w ?? 4
  const cells = new Set<string>()
  let length = 0,
    speed = 0,
    turn = 0,
    pitch = 0,
    interval = 0,
    shortest = Infinity
  for (let i = 0; i < seconds * 10; i++) {
    // Uneven frame times average 100 ms per step. The tour substeps internally.
    const dt = i % 2 ? 0.176 : 0.024
    const before = { ...p }
    camera.update(dt)
    if (!clearAt(boxes, p.x, p.z)) throw Error('Kollision bei ' + JSON.stringify(p))
    if (i > 50 && !clearAt([gate], p.x, p.z)) throw Error('Auslöser betreten')
    const step = Math.hypot(p.x - before.x, p.z - before.z)
    length += step
    interval += step
    if (i % 100 === 99) {
      shortest = Math.min(shortest, interval)
      interval = 0
    }
    cells.add(Math.floor(p.x / cell) + '/' + Math.floor(p.z / cell))
    speed = Math.max(speed, step / dt)
    turn = Math.max(turn, Math.abs(p.yaw - before.yaw) / dt)
    pitch = Math.max(pitch, Math.abs(p.pitch - before.pitch) / dt)
  }
  expect(initial).toEqual(snapshot)
  expect(speed).toBeLessThan(2)
  expect(turn).toBeLessThan(1.5)
  expect(pitch).toBeLessThan(0.7)
  expect(shortest).toBeGreaterThan(4)
  expect(length).toBeGreaterThan(seconds)
  return cells.size
}

describe.each(maps.map((level) => ({ level, id: level.campaign?.id ?? level.id })))(
  'Kamerafahrt $id',
  ({ level }) => {
    it('wechselt über drei Minuten mehrfach den Raum und belässt den pausierten Spielstand', () => {
      const game = new Game(level, null, () => 0)
      game.pause()
      expect(exercise(level, game.pose, 180)).toBeGreaterThan(8)
      expect(game.mode).toBe('pause')
      expect(game.started).toBe(false)
      expect(game.elapsed).toBe(0)
      expect(game.pose).toEqual(level.start)
    })

    it('kommt vom Rand der Zielschwelle und aus beliebigen freien Positionen wieder weg', () => {
      const rand = random(level.seed + 11)
      const boxes = [...level.walls, ...level.obstacles]
      for (const side of [-1, 1]) {
        const initial = { ...level.exit, x: level.exit.x + side * 0.91, z: level.exit.z + 0.001, crouch: 1 }
        exercise(level, initial, 20)
      }
      for (let i = 0; i < 3; i++) {
        let x, z
        do {
          x = rand() * level.width
          z = rand() * level.depth
        } while (!clearAt(boxes, x, z))
        exercise(level, { x, z, yaw: rand() * 6.28, pitch: rand() * 2.76 - 1.38, crouch: rand() }, 20)
      }
    })
  }
)

it('erlaubt wiederholbare Varianten und kompensiert keine langen inaktiven Tabs durch Sprünge', () => {
  const [level] = levels
  const cameras = [21, 21, 42].map((seed) => new CameraTour(level, level.start, random(seed)))
  for (const camera of cameras) {
    camera.update(0)
    camera.update(NaN)
    expect(camera.pose).toEqual(level.start)
    camera.update(90)
    expect(Math.hypot(camera.pose.x - level.start.x, camera.pose.z - level.start.z)).toBeLessThan(0.5)
    for (let i = 0; i < 1200; i++) camera.update(1 / 60)
  }
  expect(cameras[0].pose).toEqual(cameras[1].pose)
  expect(cameras[0].pose.x).not.toBeCloseTo(cameras[2].pose.x)
})

it('behält beim Start unter einer niedrigen Decke die freie Kamerahöhe und bleibt beweglich', () => {
  const [office] = levels
  const { x, z } = office.start
  const level = { ...office, lowCeilings: [{ x, z, w: 1.5, d: 1.5, clearance: 1.2 }] }
  const tour = new CameraTour(level, { ...office.start, crouch: 1 }, random(27))
  let farthest = 0
  for (let i = 0; i < 200; i++) {
    tour.update(0.05)
    if (!clearAt(level.lowCeilings, tour.pose.x, tour.pose.z)) expect(tour.pose.crouch).toBe(1)
    farthest = Math.max(farthest, Math.hypot(tour.pose.x - x, tour.pose.z - z))
  }
  expect(farthest).toBeGreaterThan(2)
})
