import { describe, expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { pose } from '../src/levels'
import { analyze, traversable } from '../tools/levels/analyzer'
import { navigation } from '../tools/levels/analyzerNavigation'
import { network } from '../tools/levels/analyzerGraph'
import { sight } from '../tools/levels/analyzerObservation'
import { drive } from '../tools/levels/drive'
import { plan } from '../tools/levels/plan'

function hall(): CampaignLevel {
  return {
    id: 'office',
    name: 'Test',
    seed: 35,
    time: '21:17',
    version: 1,
    width: 3,
    depth: 3,
    ceiling: 3.06,
    start: pose(1.5, 2.4),
    exit: pose(1.5, 0.6),
    obstacles: [],
    walls: [],
    campaign: {
      schema: 1,
      title: 'Halle',
      revision: '',
      inventory: '',
      generator: 1,
      rules: 1,
      difficulty: '',
      slot: 1,
      id: 'test-01',
      rooms: [{ id: 0, zone: 'hall', x: 1.5, z: 1.5, w: 3, d: 3 }],
      portals: [],
      spawn: 0,
      goal: 0,
      instances: [],
      lights: [],
      trigger: { x: 1.5, z: 0.4, w: 2.42, d: 0.4 },
    },
  }
}

function connected() {
  const level = hall()
  const { campaign: c } = level
  level.depth = 6
  c.rooms.push({ ...c.rooms[0], id: 1, z: 4.5 })
  level.start.z = 4.5
  c.spawn = 1
  c.portals.push({ a: 0, b: 1, x: 1.5, z: 3, w: 1.8, d: 0.2 })
  for (const x of [0.3, 2.7]) level.walls.push({ id: String(x), x, z: 3, w: 0.6, d: 0.2, surface: 'solid' })
  return level
}

describe('Portalnavigation', () => {
  it('erzeugt in einer offenen 3 × 3-Halle trotz alternativer Sichtlinien keinen Zyklus', () => {
    const report = analyze(hall())
    expect(report).toMatchObject({ branches: 0, cycles: 0, turns: 0, reachable: 1, components: 1, ambiguous: false })
    expect(report.length).toBeCloseTo(1.8, 8)
    expect(report.navigation.edges).toBeGreaterThan(1)
    expect(report.longestStraight).toBeCloseTo(report.length, 8)
    expect(report.delta.length).toBe(0)
    expect(report.route.at(-1)).toEqual({ x: 1.5, z: 0.6 })
  })

  it('meldet bei Luftlinie null keinen definierten Umwegfaktor', () => {
    const level = hall()
    level.start = { ...level.exit }
    expect(analyze(level)).toMatchObject({ length: 0, detour: null })
  })

  it('prüft den ganzen Kreis-Sweep, auch schräg an einer Ecke und über haarfeine Wände', () => {
    const thin = { x: 2.008, z: 1, w: 0.0001, d: 1 }
    expect(traversable({ x: 0, z: 1 }, { x: 7, z: 1 }, [thin])).toBe(false)
    const corner = { x: 1.5, z: 1.5, w: 1, d: 1 }
    const cut = (t: number) => traversable({ x: t, z: 0 }, { x: 0, z: t }, [corner])
    expect(cut(1.58)).toBe(false)
    expect(cut(1.54)).toBe(true)
    expect(traversable({ x: 0.7, z: 1 }, { x: 0.7, z: 2 }, [corner])).toBe(true)
    expect(traversable({ x: 0.701, z: 1 }, { x: 0.701, z: 2 }, [corner])).toBe(false)
  })

  it('misst auf den finalen Kollisionskörpern statt nur auf der Mittellinie', () => {
    const level = connected()
    level.obstacles.push({ kind: 'crate', x: 1.15, z: 3, w: 0.74, d: 0.36, yaw: 0 })
    const report = analyze(level)
    expect(report.raw.length).toBeCloseTo(3.9)
    expect(report.delta.length).toBeGreaterThan(0)
    expect(report.delta.changedCrossings).toHaveLength(1)
    expect(report.rooms).toEqual([1, 0])
    expect(report.mandatory).toEqual([0])
    expect(report.passages[0].polyline).toHaveLength(3)
    level.obstacles[0].w = 1.5
    expect(() => analyze(level)).toThrow(/test-01.*Einrichtung.*Durchgang.*0.*1.5, 3/)
  })

  it('lehnt Glas vor dem Zieleintritt und eine versperrte Startpose ab', () => {
    const level = connected()
    level.walls.push({ id: 'pane', surface: 'glass', x: 1.5, z: 1, w: 3, d: 0.05 })
    expect(() => analyze(level)).toThrow(/test-01.*Rohbau.*Zieleintritt.*1.5, 0.6/)
    level.obstacles.push({ kind: 'crate', x: 1.5, z: 4.5, w: 0.75, d: 0.75, yaw: 0 })
    expect(() => navigation(level, true)).toThrow(/test-01.*Spawn.*4.5/)
  })

  it('beachtet Körperhöhe in beiden Haltungen', () => {
    const level = connected()
    level.lowCeilings = [{ x: 1.5, z: 3, w: 3, d: 0.2, clearance: 1.8 }]
    expect(analyze(level).duckSegments).toEqual([])
    level.lowCeilings[0].clearance = 1.2
    expect(analyze(level).duckSegments.length).toBeGreaterThan(0)
    level.lowCeilings[0].clearance = 1.19
    expect(() => analyze(level)).toThrow(/Durchgang/)
  })

  it('trennt eine transparente Barriere, Sicht und geschätzte Lesbarkeit im Licht', () => {
    const level = connected()
    const c = level.campaign
    c.rooms.push(
      { id: 2, x: 4.5, z: 4.5, w: 3, d: 3, zone: 'office' },
      { id: 3, x: 1.5, z: 7.5, w: 3, d: 3, zone: 'office', landmark: 'Kopierer' }
    )
    c.portals.push({ a: 1, b: 2, x: 3, z: 4.5, w: 0.2, d: 2 }, { a: 1, b: 3, x: 1.5, z: 6, w: 2, d: 0.2 })
    const graph = network(4, [
      [0, 1, 3],
      [1, 2, 3],
      [1, 3, 3],
    ])
    const wall = level.walls[0]
    Object.assign(wall, { x: 1.5, z: 1, w: 3, surface: 'glass' })
    const looks = () => sight(level, graph, [1], [3, 1, 0]).samples[0].at
    expect(looks().exit.visible).toBe(true)
    wall.surface = 'solid'
    expect(looks().exit.visible).toBe(false)
    expect(looks().landmarks[0].visible).toBe(true)
    level.id = 'tunnels'
    expect(looks().landmarks[0].readableEstimate).toBe(false)
    c.lights.push({ x: 1.5, z: 7.5, y: 2.6, color: 0xffffff, mount: 'test', power: 20, range: 5 })
    expect(looks().landmarks[0].readableEstimate).toBe(true)
  })

  it('wiederholt die begrenzten Suchläufe deterministisch', () => {
    const level = connected()
    const a = analyze(level)
    const b = analyze(JSON.parse(JSON.stringify(level)))
    expect(a).toEqual(b)
    expect(a.simulations).toHaveLength(2)
    for (const result of a.simulations) {
      expect(result.abortedShare).toBe(0)
      expect(result.completed).toBe(result.runs)
      expect(result.excess?.median).toBeCloseTo(0)
    }
  })

  it('prüft den Zieleintritt mit echter Bewegung und stoppt bei nachträglich gesperrtem Portal', () => {
    const level = connected()
    const solution = analyze(level)
    const run = drive(level, solution)
    expect(run.durationMs).toBeGreaterThan(1000)
    expect(run.length).toBeCloseTo(solution.length, 1)
    level.lowCeilings = [{ x: 1.5, z: 3, w: 3, d: 0.2, clearance: 1.3 }]
    const lowRun = drive(level, analyze(level))
    expect(lowRun.crouched).toBe(true)
    expect(lowRun.durationMs).toBeGreaterThan(run.durationMs)
    level.walls.push({ id: 'pane', surface: 'glass', x: 1.5, z: 1, w: 3, d: 0.05 })
    expect(() => drive(level, solution)).toThrow(/test-01.*Kein Zieleintritt/)
  })

  it('zeichnet acht unabhängige SVG-Ebenen und hebt Kollisionen eines veralteten Plans hervor', () => {
    const level = connected()
    level.campaign.title = 'Gleis <1> & <2>'
    const solution = analyze(level)
    const svg = plan(level, solution)
    expect(svg).toContain('Gleis &lt;1&gt; &amp; &lt;2&gt;')
    for (const id of ['structure', 'furniture', 'solution', 'branches', 'ends', 'mounts', 'lights', 'conflicts']) {
      expect(svg).toContain('data-key="' + id + '"')
      expect(svg).toContain('id="layer-' + id + '"')
    }
    expect(svg).toContain('id="layer-conflicts" display="none"')
    level.walls.push({ id: 'pane', surface: 'glass', x: 1.5, z: 1, w: 3, d: 0.05 })
    expect(plan(level, solution)).toContain('id="layer-conflicts" display="inline"')
  })
})
