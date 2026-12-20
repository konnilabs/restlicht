import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CampaignLevel, Catalog } from '../src/campaign'
import { levels, pose } from '../src/levels'
import { clearAt, EXIT_HALF_WIDTH, Game, IDLE, RADIUS, SPEED } from '../src/sim'
import type { Level } from '../src/types'

const catalog: Catalog = JSON.parse(readFileSync('public/levels/index.json', 'utf8'))
const maps: Level[] = [
  ...levels,
  ...catalog.levels.map(({ file }): CampaignLevel => JSON.parse(readFileSync('public' + file, 'utf8'))),
]
const limit = EXIT_HALF_WIDTH - RADIUS

// Local approach fixtures. Retain every physical wall, collider and trigger
// from the published level and drive only through regular Game.step inputs.
function approach(level: Level, x: number, dz: number, forward: number, right: number, crouch: boolean) {
  let ms = 0
  const game = new Game({ ...level, start: pose(x, level.exit.z + dz) }, null, () => ms)
  const clear = () => clearAt(game.solids, game.pose.x, game.pose.z)
  expect(clear()).toBe(true)
  const command = { ...IDLE, forward, right, crouch }
  game.step(command)
  const frames = [7, 37, 16, 104, 29]
  for (let i = 0; ms < 1600 && game.mode === 'play'; i++) {
    ms += frames[i % frames.length]
    game.step(command)
    if (!clear()) throw Error('Kollision bei ' + game.pose.x + ', ' + game.pose.z)
  }
  expect(game.pose.crouch).toBe(+crouch)
  return game
}

describe.each(maps.map((level) => ({ level, id: level.campaign?.id ?? level.id })))('Lichtportal $id', ({ level }) => {
  const { x, z } = level.exit
  it('löst beim Streifen beider Pfosten auch schräg und geduckt aus', () => {
    for (const side of [-1, 1]) {
      const post = level.walls.find(
        (w) => Math.abs(w.x - x - side * 1.31) < 1e-6 && Math.abs(w.z + w.d / 2 - z - 0.15) < 1e-6
      )!
      // Use the physical contact coordinate. Reconstructing it as x ± 0.91
      // changes the last bits on large maps, hiding the original regression.
      const tangent = post.x - side * post.w / 2 - side * RADIUS
      expect(Math.abs(tangent - x)).toBeCloseTo(limit, 10)
      for (const crouch of [false, true]) {
        for (const [from, right] of [[tangent, 0], [x + side * 0.4, side * 0.5]]) {
          const game = approach(level, from, 1.25, 1, right, crouch)
          expect(game.mode).toBe('result')
          expect(Math.abs(game.pose.x - x)).toBeCloseTo(limit, 7)
          expect(game.pose.z).toBeLessThan(z)
          // Finish in the first substep, before the rear wall is reached.
          expect(z - game.pose.z).toBeLessThanOrEqual(SPEED / 120 + 1e-8)
        }
      }
    }
  })

  it('blockiert seitliches Ausbrechen, löst weder am Pfosten noch rückwärts aus', () => {
    for (const side of [-1, 1]) {
      const postX = x + side * 1.31
      expect(clearAt(level.walls, postX, z)).toBe(false)
      for (const crouch of [false, true]) {
        // In the classic Tunnels alcove the adjacent wall already prevents
        // a straight-on approach to the centre of either post.
        if (clearAt(level.walls, postX, z + 1.25)) {
          const frontal = approach(level, postX, 1.25, 1, 0, crouch)
          expect(frontal.mode).toBe('play')
          expect(frontal.pose.z).toBeCloseTo(z + 0.15 + RADIUS, 7)
        }
        const lateral = approach(level, x, 0.05, 0, side, crouch)
        expect(lateral.mode).toBe('play')
        expect(lateral.pose.x).toBeCloseTo(x + side * limit, 7)
        expect(lateral.pose.z).toBeCloseTo(z + 0.05, 7)
        const reverse = approach(level, x + side * 0.65, -0.025, -1, 0, crouch)
        expect(reverse.mode).toBe('play')
        expect(reverse.pose.z).toBeGreaterThan(z)
      }
    }
  })
})

it('erweitert den Auslöser auch ohne Pfosten um keinen Millimeter', () => {
  const level = { ...levels[0], walls: [], obstacles: [] }
  for (const side of [-1, 1]) {
    const game = approach(level, level.exit.x + side * (limit + 0.001), 1.25, 1, 0, false)
    expect(game.pose.z).toBeLessThan(level.exit.z)
    expect(game.mode).toBe('play')
  }
})
