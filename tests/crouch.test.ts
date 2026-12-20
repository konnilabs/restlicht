import { describe, expect, it } from 'vitest'
import { pose } from '../src/levels'
import { clearAt, eyeHeight, Game, IDLE, RADIUS, type Command } from '../src/sim'
import type { Level } from '../src/types'

const duck = { ...IDLE, crouch: true }
const walk = { ...IDLE, forward: 1 }
const crawl = { ...walk, crouch: true }
const lintel = { x: 4, z: 5, w: 4, d: 1, clearance: 1.2 }

function corridor(props: Partial<Level> = {}) {
  const level: Level = {
    id: 'tunnels',
    name: 'Test',
    seed: 1,
    version: 1,
    time: '00:00',
    width: 8,
    depth: 10,
    ceiling: 3,
    start: pose(4, 7),
    exit: pose(4, 0),
    walls: [],
    obstacles: [],
    ...props,
  }
  let ms = 0
  const game = new Game(level, null, () => ms)
  function tick(input: Command, delta: number, frames = 1) {
    for (let i = 0; i < frames; i++) game.step(input, (ms += delta))
  }
  return { game, tick }
}

describe('Ducken', () => {
  it('startet die Uhr auch im Stand und senkt den Blick mit weichem Anlauf und Auslauf', () => {
    const { game, tick } = corridor()
    tick(duck, 5000)
    expect(game.started).toBe(true)
    expect(game.elapsed).toBe(0)
    expect(eyeHeight(game.pose.crouch)).toBeCloseTo(1.62)
    tick(duck, 57.5)
    expect(game.pose.crouch).toBeCloseTo(0.15625)
    tick(duck, 57.5)
    expect(game.pose.crouch).toBeCloseTo(0.5)
    tick(duck, 115)
    expect(game.pose.crouch).toBe(1)
    expect(eyeHeight(game.pose.crouch)).toBeCloseTo(1.02)
    tick(IDLE, 230)
    expect(game.pose).toEqual(game.level.start)
    expect(game.elapsed).toBe(460)
  })

  it('kehrt die Bewegung ohne Sprung um und interpoliert unabhängig von den Framezeiten', () => {
    const a = corridor(), b = corridor()
    a.tick(duck, 0)
    b.tick(duck, 0)
    a.tick(duck, 135)
    b.tick(duck, 5, 27)
    expect(a.game.pose.crouch).toBeCloseTo(b.game.pose.crouch, 9)
    a.tick(IDLE, 20)
    expect(a.game.pose.crouch).toBeCloseTo(0.5)
    a.tick(duck, 115)
    expect(a.game.pose.crouch).toBe(1)
  })

  it('halbiert das Gehtempo bei gleichem Kollisionsradius', () => {
    const { game, tick } = corridor({ walls: [{ x: 4, z: 3, w: 6, d: 0.1 }] })
    tick(crawl, 0)
    tick(crawl, 20, 50)
    const before = game.pose.z
    tick(crawl, 20, 50)
    expect(before - game.pose.z).toBeCloseTo(1.55, 5)
    tick(crawl, 800, 4)
    expect(game.pose.z).toBeCloseTo(3.05 + RADIUS)
  })

  it('unterscheidet Kopfhöhe und Augenhöhe auch bei knapper Durchfahrt', () => {
    const high = corridor({ lowCeilings: [{ ...lintel, clearance: 1.8 }] })
    const low = corridor({ lowCeilings: [{ ...lintel, clearance: 1.79 }] })
    high.tick(walk, 100, 12)
    low.tick(walk, 100, 12)
    expect(high.game.pose.z).toBeLessThan(4.5 - RADIUS)
    expect(low.game.pose.z).toBeCloseTo(5.5 + RADIUS)
  })

  it('blockiert den Kopf bis zur passenden Höhe und wartet beim Aufstehen auch auf den hinteren Rand', () => {
    const { game, tick } = corridor({ lowCeilings: [lintel] })
    tick(walk, 100, 8)
    const edge = 5.5 + RADIUS
    expect(game.pose.z).toBeCloseTo(edge)
    tick(crawl, 200)
    expect(game.pose.z).toBeCloseTo(edge)
    tick(crawl, 150)
    expect(game.pose.z).toBeLessThan(edge)
    expect(game.pose.z).toBeGreaterThan(5.5)
    tick(IDLE, 500)
    expect(game.pose.crouch).toBe(1)
    for (let i = 0; i < 90 && !clearAt([lintel], game.pose.x, game.pose.z); i++) {
      expect(game.pose.crouch).toBe(1)
      tick(walk, 20)
    }
    expect(game.pose.z).toBeLessThan(4.5 - RADIUS)
    tick(IDLE, 230)
    expect(game.pose.crouch).toBe(0)
  })

  it('passiert eine 1,50 m hohe Öffnung schon im Übergang', () => {
    const { game, tick } = corridor({ lowCeilings: [{ ...lintel, clearance: 1.5 }] })
    tick(walk, 120, 8)
    tick(crawl, 100)
    expect(game.pose.z).toBeCloseTo(5.5 + RADIUS)
    tick(crawl, 60)
    expect(game.pose.z).toBeLessThan(5.5 + RADIUS)
    expect(game.pose.crouch).toBeLessThan(1)
    tick(IDLE, 900)
    expect(eyeHeight(game.pose.crouch) + 0.18).toBeLessThanOrEqual(1.5)
  })

  it('blockiert auch geduckt eine zu niedrige, dünne Kante bei langen Frames', () => {
    const low = { ...lintel, d: 0.002, clearance: 1.19 }
    const { game, tick } = corridor({ lowCeilings: [low] })
    tick(crawl, 900, 12)
    expect(game.pose.z).toBeCloseTo(5.001 + RADIUS)
    expect(game.pose.crouch).toBe(1)
  })

  it('friert die Haltung auf Karte und in Pause ein und setzt sie beim Neustart zurück', () => {
    const { game, tick } = corridor()
    tick(duck, 0)
    tick(duck, 115)
    const before = { ...game.pose }
    game.toggleMap()
    tick(IDLE, 5000)
    expect(game.pose).toEqual(before)
    game.pause()
    tick(duck, 10000)
    expect(game.pose).toEqual(before)
    expect(game.elapsed).toBe(5115)
    game.resume()
    game.toggleMap()
    tick(IDLE, 0)
    expect(game.pose).toEqual(before)
    game.restart()
    tick(walk, 20, 2)
    expect(game.pose.crouch).toBe(0)
    expect(game.elapsed).toBe(20)
  })
})
