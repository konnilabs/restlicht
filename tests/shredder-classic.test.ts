import { describe, expect, it } from 'vitest'
import { levels, pose } from '../src/levels'
import { clearAt, Game, IDLE, RADIUS } from '../src/sim'
import { models, rules } from '../tools/levels/assetsInventory'

describe('Aktenvernichter im Office-Klassiker', () => {
  const level = levels.find((l) => l.id === 'office')!
  const machine = level.obstacles.find((p) => p.kind === 'shredder')!

  it('übernimmt die Stellfläche aus Blender und lässt Platz zur Bedienung', () => {
    const [w, , d] = models.shredder.dimensions
    expect(machine).toMatchObject({ w, d, yaw: 0 })
    const front = machine.z + d / 2
    expect(clearAt([...level.walls, ...level.obstacles], machine.x, front + rules.shredder.clearance)).toBe(true)
  })

  it.each([false, true])('stoppt die Spielfigur an der Vorderseite bei crouch=%s', (crouch) => {
    const game = new Game(level, null, () => 0)
    game.pose = pose(machine.x, machine.z + 1.5)
    for (let ms = 0; ms <= 1000; ms += 20) game.step({ ...IDLE, forward: 1, crouch }, ms)
    expect(game.pose.z).toBeCloseTo(machine.z + machine.d / 2 + RADIUS, 4)
  })
})
