import { describe, expect, it } from 'vitest'
import { levels, pose } from '../src/levels'
import { airport, office, tunnels } from '../tools/levels/classics'
import { driver } from '../src/route'
import { bestTime, clearAt, formatTime, Game, IDLE, RADIUS, SPEED } from '../src/sim'
import type { Level } from '../src/types'

function memory() {
  const entries = new Map<string, string>()
  return {
    writes: 0,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem(key: string, value: string) {
      entries.set(key, value)
      this.writes++
    },
  }
}

function track(): Level {
  return { ...office(), start: pose(0, 3), exit: pose(0, 0), walls: [], obstacles: [] }
}

const walk = { ...IDLE, forward: 1 }
describe('Lauf und Uhr', () => {
  it('ignoriert Wartezeit und startet mit der ersten Bewegung', () => {
    let ms = 0
    const game = new Game(track(), null, () => ms)
    ms = 30000
    game.step(IDLE)
    game.pause()
    ms += 1400
    game.resume()
    expect(game.started).toBe(false)
    game.step(walk)
    expect(game.started).toBe(true)
    ms += 1537
    expect(game.elapsed).toBe(1537)
    expect(formatTime(61537)).toBe('01:01,53')
  })

  it('hält Position und Blick auf der Karte fest, lässt die Uhr weiterlaufen', () => {
    let ms = 0
    const game = new Game(track(), null, () => ms)
    ms = 7000
    game.toggleMap()
    ms += 512
    game.step({ ...walk, lookX: 0.7, turn: 1 })
    expect(game.pose).toEqual(game.level.start)
    expect(game.elapsed).toBe(512)
    game.pause()
    ms += 14000
    game.toggleMap()
    expect(game.elapsed).toBe(512)
    expect(game.mode).toBe('pause')
    game.resume()
    expect(game.mode).toBe('map')
    expect(game.maps).toBe(1)
    ms += 221
    game.toggleMap()
    expect(game.mode).toBe('play')
    expect(game.elapsed).toBe(733)
    game.toggleMap()
    expect(game.maps).toBe(2)
  })

  it('löscht Bewegung bei Pause und Kartennutzung ohne Zeit- oder Positionssprung', () => {
    let ms = 0
    const game = new Game(track(), null, () => ms)
    game.step(walk)
    game.step(walk, (ms += 200))
    expect(game.pose.z).toBeLessThan(3)
    const before = { ...game.pose }
    game.pause()
    ms += 60000
    game.pause()
    game.resume()
    game.step(IDLE, (ms += 26))
    expect(game.elapsed).toBe(226)
    expect(game.pose).toEqual(before)
    game.toggleMap()
    ms += 5000
    game.toggleMap()
    game.step(walk, (ms += 16))
    expect(game.elapsed).toBe(5242)
    expect(before.z - game.pose.z).toBeLessThan(0.01)
  })

  it('beendet nur beim Durchqueren der lichten Schwelle', () => {
    for (const x of [0.9, 1, 2]) {
      const course = track()
      course.start.x = x
      let ms = 0
      const game = new Game(course, null, () => ms)
      for (let i = 0; i < 80; i++) game.step(walk, (ms += 20))
      expect(game.mode).toBe(x === 0.9 ? 'result' : 'play')
    }
  })

  it('speichert einmal pro Rekord, getrennt nach Layout, Seed und Ort', () => {
    const storage = memory(),
      level = track()
    let ms = 0
    const game = new Game(level, storage, () => ms)
    const finish = () => {
      for (let i = 0; i < 80; i++) game.step(walk, (ms += 20))
      expect(game.mode).toBe('result')
    }
    game.toggleMap()
    ms += 2000
    game.toggleMap()
    finish()
    const first = game.elapsed
    expect(game.record).toBe(true)
    expect(game.previousBest).toBeNull()
    expect(game.best).toBe(first)
    game.pause()
    game.toggleMap()
    finish()
    expect(game.elapsed).toBe(first)
    expect(storage.writes).toBe(1)
    expect(bestTime({ ...level, version: 7 }, storage)).toBeNull()
    expect(bestTime({ ...level, seed: 9523 }, storage)).toBeNull()
    expect(bestTime({ ...level, id: 'airport' }, storage)).toBeNull()

    game.restart()
    expect(game.maps).toBe(0)
    expect(game.elapsed).toBe(0)
    expect(game.previousBest).toBe(first)
    expect(game.pose).toEqual(level.start)
    finish()
    expect(game.elapsed).toBeLessThan(first)
    expect(game.record).toBe(true)
    const second = game.elapsed
    game.restart()
    game.toggleMap()
    ms += 1000
    game.toggleMap()
    finish()
    expect(game.record).toBe(false)
    expect(game.best).toBe(second)
    expect(new Game(level, storage).previousBest).toBe(second)
    expect(storage.writes).toBe(2)
  })

  it('bleibt bei gesperrtem Speicher spielbar', () => {
    let ms = 0
    const denied = () => {
      throw new Error('Zugriff verweigert')
    }
    const game = new Game(track(), { getItem: denied, setItem: denied }, () => ms)
    for (let i = 0; i < 80; i++) game.step(walk, (ms += 20))
    expect(game.mode).toBe('result')
    game.restart()
    expect(game.previousBest).toBeGreaterThan(0)
  })
})

describe('Spielerkreis', () => {
  it('gleitet an sehr dünnen Hindernissen bis in die Ecke, auch bei langen Frames', () => {
    const level = track()
    level.walls.push({ x: 0, z: 2.5, w: 6, d: 0.002 }, { x: 2, z: 3, w: 0.2, d: 6 })
    let ms = 0
    const game = new Game(level, null, () => ms)
    game.step(walk)
    for (const dt of [750, 200, 21, 1000, 700, 500, 300]) {
      game.step({ ...walk, right: 1 }, (ms += dt))
      expect(game.pose.z).toBeGreaterThanOrEqual(2.501 + RADIUS - 1e-8)
      expect(clearAt(game.solids, game.pose.x, game.pose.z)).toBe(true)
    }
    expect(game.pose.x).toBeCloseTo(1.9 - RADIUS)
    expect(game.pose.z).toBeCloseTo(2.501 + RADIUS)
    expect(game.elapsed).toBe(ms)
  })

  it('beschleunigt sanft und begrenzt die Diagonalgeschwindigkeit', () => {
    const level = track()
    let ms = 0
    const game = new Game(level, null, () => ms)
    for (let i = 1; i <= 50; i++) {
      const old = { ...game.pose }
      game.step({ ...walk, right: 1 }, (ms += 20))
      const speed = Math.hypot(game.pose.x - old.x, game.pose.z - old.z) / 0.02
      expect(speed).toBeLessThanOrEqual(SPEED + 1e-6)
      if (i === 1) expect(speed).toBeLessThan(SPEED / 2)
      if (i === 50) expect(speed).toBeCloseTo(SPEED)
    }
  })
})

describe.each(levels)('$name', (level) => {
  it('erzeugt bei gleichem Seed denselben Grundriss und dieselbe Möblierung', () => {
    const build = { office, airport, tunnels }[level.id]
    expect(build(level.seed)).toEqual(level)
  })

  it('lässt alle Räume mit tatsächlichem Spielerradius betreten', () => {
    const solids = [...level.walls, ...level.obstacles]
    const w = level.width * 10,
      d = level.depth * 10
    const cell = (x: number, z: number) => Math.round(z * 10) * w + Math.round(x * 10)
    const open = Array.from({ length: w * d }, (_, i) => clearAt(solids, (i % w) / 10, Math.floor(i / w) / 10))
    const first = cell(level.start.x, level.start.z)
    expect(open[first]).toBe(true)
    const queue = [first]
    open[first] = false
    for (const i of queue) {
      for (const next of [i + 1, i - 1, i + w, i - w]) {
        if (open[next]) {
          queue.push(next)
          open[next] = false
        }
      }
    }
    expect(queue).toContain(cell(level.exit.x, level.exit.z))
    // At most 0.1 m² of tiny isolated slivers behind corner props.
    expect(open.filter(Boolean).length).toBeLessThanOrEqual(10)
  })

  it.each([[16], [101], [7, 37, 150, 325, 29]])(
    'erreicht das Ziel über Steuereingaben (erster Frame %d ms)',
    (...frameTimes) => {
      let ms = 0,
        frame = 0
      const game = new Game(level, null, () => ms)
      const drive = driver(level)
      while (game.mode === 'play' && ms < 90000) {
        ms += frameTimes[frame++ % frameTimes.length]
        game.step(drive(game.pose))
        if (!clearAt(game.solids, game.pose.x, game.pose.z)) throw new Error('Kollision auf Testfahrt')
      }
      expect(game.mode).toBe('result')
      expect(Math.abs(game.pose.x - level.exit.x)).toBeLessThan(1.21 - RADIUS)
      expect(game.pose.z).toBeLessThan(level.exit.z)
    }
  )
})
