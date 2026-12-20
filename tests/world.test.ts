import { afterEach, describe, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { levels, pose } from '../src/levels'
import { Lighting, panelLamps } from '../src/light'
import { clearAt, Game, IDLE } from '../src/sim'
import { tunnelFixtures } from '../src/tunnels'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Orientierung und Sichtlinien', () => {
  it('schattet das Deckenfeld an der Kopierraumwand und am Sturz ab', () => {
    const field = new Lighting(levels[0], panelLamps(9, levels[0].ceiling, 14.67, 0xbce7ff, 30, 6.1, true))
    function power(x: number, y: number, z: number) {
      field.sample(x, y, z)
      return field.extra.g
    }
    expect(power(11, 1.4, 13.11)).toBeGreaterThan(0.1)
    expect(power(11, 1.4, 12.85)).toBe(0)
    expect(power(9, 2.75, 12.85)).toBe(0)
    expect(power(9, 1, 12.85)).toBeGreaterThan(0)
  })
  it('verteilt die Leistung der beiden Röhren symmetrisch und überwiegend nach unten', () => {
    const level = levels[0]
    const samples = panelLamps(9, level.ceiling, 17.2, 0xadddff, 24, 6.45, true)
    expect(samples.reduce((sum, l) => sum + l.power, 0)).toBeCloseTo(24)
    const field = new Lighting(level, samples)
    function power(x: number, y: number, z: number, normal: number) {
      field.sample(x, y, z, 0, normal, 0)
      return field.extra.b
    }
    expect(power(9.3, 1.4, 17.33, 1)).toBeCloseTo(power(8.7, 1.4, 17.07, 1))
    expect(power(9, level.ceiling, 17.2, -1)).toBeLessThan(power(9, 1.4, 17.2, 1) * 0.25)
  })
  it('hält die Stellfläche und Bedienseite des Kopierers im Office frei zugänglich', () => {
    const level = levels[0]
    const copiers = level.obstacles.filter((o) => o.kind === 'copier')
    expect(copiers).toHaveLength(1)
    const { x, z, w, d, yaw } = copiers[0]
    const [width, , depth] = models.copier.collision[0].size
    expect([w, d, yaw]).toEqual([width, depth, 0])
    const [dx, , dz] = models.copier.anchors.display
    expect(dz).toBeGreaterThan(0)
    expect(clearAt([...level.walls, ...level.obstacles], x + dx, z + dz + 0.5)).toBe(true)
  })
  it('montiert alle 24 Kellerleuchten bündig und mit freier Vorderseite', () => {
    const level = levels[2]
    const fixtures = tunnelFixtures(level)
    expect(fixtures).toHaveLength(24)
    for (const [x, z, yaw] of fixtures) {
      const nx = Math.sin(yaw),
        nz = Math.cos(yaw)
      for (const side of [-0.11, 0, 0.11]) {
        const free = (depth: number) =>
          clearAt(level.walls, x + nx * depth + nz * side, z + nz * depth - nx * side, 0.0001)
        const label = `Leuchte bei (${x}, ${z})`
        expect(free(-0.001), label).toBe(false)
        expect(free(0.001), label).toBe(true)
        expect(free(0.24), label).toBe(true)
        expect(free(0.34), label).toBe(true)
      }
    }
  })
  it('entfernt die Leuchte zusammen mit ihrer Seitenwand am Durchgang', () => {
    const level = levels[2]
    const walls = level.walls.filter((wall) => wall.x !== 21 || wall.w >= wall.d)
    expect(tunnelFixtures({ ...level, walls })).toHaveLength(23)
  })
  it('hält die Bedienseite der Pumpen zur Laufseite frei', () => {
    const level = levels[2]
    for (const pump of level.obstacles.filter((o) => o.kind === 'pump')) {
      const x = pump.x,
        z = pump.z + 1.07 * Math.cos(pump.yaw)
      expect(clearAt([...level.walls, ...level.obstacles], x, z), JSON.stringify(pump)).toBe(true)
    }
  })
  it.each(levels)('schließt in $name den Weg seitlich hinter der Schwelle', (level) => {
    const { x, z } = level.exit
    for (const side of [-1, 1]) expect(clearAt(level.walls, x + 1.31 * side, z * 0.5)).toBe(false)
  })
  it('berechnet keine Bewegung aus der Wartezeit vor dem Start', () => {
    const level = levels[0]
    const game = new Game(level, null, () => 0)
    game.step({ ...IDLE, forward: 1 }, 780)
    expect(game.pose).toEqual(level.start)
    expect(game.elapsed).toBe(0)
  })
  it('behält eine Bestzeit bei gesperrtem Speicher auch im nächsten Lauf', () => {
    const denied = () => {
      throw new Error('Zugriff verweigert')
    }
    vi.stubGlobal('localStorage', { getItem: denied, setItem: denied })
    let ms = 0
    const level = { ...levels[0], seed: 33171, start: pose(17.5, 2) }
    const g = new Game(level, undefined, () => ms)
    for (let i = 0; i < 50; i++) g.step({ ...IDLE, forward: 1 }, (ms += 20))
    expect(g.mode).toBe('result')
    expect(new Game(level).best).toBe(g.elapsed)
  })
})
