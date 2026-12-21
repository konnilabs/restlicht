import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { encodeProbes, lightVisible, ProbeField, type ProbeLayout } from '@engine/lighting'
import type { CampaignLevel, Catalog } from '../src/campaign'
import { levels } from '../src/levels'
import { Lighting, campaignLamps } from '../src/light'
import { bakeId, bakeInputs, lightingBake, loadLightingBake, switchablePanel } from '../src/lightingBake'
import { bakeIrradiance, bakeLevel } from '../tools/lighting/bake'

const catalog: Catalog = JSON.parse(readFileSync('public/levels/index.json', 'utf8'))
const maps: CampaignLevel[] = catalog.levels.map(e => JSON.parse(readFileSync('public' + e.file, 'utf8')))
const office = maps.find(l => l.campaign.id === 'office-01')!
const wall = { x: 2, z: 2, w: 0.2, d: 4, bottom: 0 }
const grid: ProbeLayout = { width: 4, depth: 4, height: 4, nx: 2, ny: 2, nz: 2, barriers: [] }

function colours(layout = grid) {
  // Left probes are red, right blue. The upper layer is twice as bright.
  const values = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0, 0.5, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1])
  return encodeProbes(layout, 'test', values)
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Aurora · räumliche Lichtproben', () => {
  it('interpoliert lineares RGB an Zellmitten, Zellkanten und der Raumgrenze', () => {
    const field = new ProbeField(grid, 'test', colours())
    const out = { r: 0, g: 0, b: 0 }
    expect(field.sample(2, 2, 2, out)).toBe(true)
    expect(out.r).toBeCloseTo(0.375, 2)
    expect(out.b).toBeCloseTo(0.375, 2)
    expect(field.sample(0, 0, 0, out)).toBe(true)
    expect(out.r).toBeCloseTo(0.5, 2)
    expect(out.b).toBe(0)
    expect(field.sample(4, 4, 4, out)).toBe(true)
    expect(out.b).toBeCloseTo(1, 2)
    expect(field.sample(-0.2, 1, 2, out)).toBe(false)
    expect(out).toEqual({ r: 0, g: 0, b: 0 })
  })

  it('trennt Beleuchtung an Wänden und Stürzen, lässt sie unter dem Sturz passieren', () => {
    const out = { r: 0, g: 0, b: 0 }
    const closed = { ...grid, barriers: [wall] }
    const field = new ProbeField(closed, 'test', colours(closed))
    expect(field.sample(1.9, 1, 2, out)).toBe(true)
    expect(out.b).toBe(0)
    expect(out.r).toBeCloseTo(0.5, 2)
    expect(field.sample(2.1, 1, 2, out)).toBe(true)
    expect(out.r).toBe(0)
    expect(field.sample(2, 1, 2, out)).toBe(false)

    const opening = { ...grid, barriers: [{ ...wall, bottom: 2 }] }
    const doorway = new ProbeField(opening, 'test', colours(opening))
    doorway.sample(1.9, 1, 2, out)
    expect(out.b).toBeGreaterThan(0)
    doorway.sample(1.9, 3, 2, out)
    expect(out.b).toBe(0)
    expect(lightVisible(opening.barriers, 1, 1, 2, 3, 3, 2)).toBe(false)
    expect(lightVisible(opening.barriers, 3, 3, 2, 1, 1, 2)).toBe(false)
  })

  it('weist unbekannte Versionen, andere Geometrie, ungültige Werte und defekte Dateien zurück', () => {
    const bytes = colours()
    expect(() => new ProbeField(grid, 'next', bytes)).toThrow('Stale')
    expect(() => colours({ ...grid, barriers: [{ ...wall, w: 0 }] })).toThrow('barrier')
    expect(() => new ProbeField({ ...grid, barriers: [wall] }, 'test', bytes)).toThrow('Stale')
    expect(() => new ProbeField(grid, 'test', bytes.slice(0, -1))).toThrow('Invalid')
    expect(() => encodeProbes(grid, 'test', new Float32Array(24).fill(NaN))).toThrow('irradiance')
    bytes[12] ^= 1
    expect(() => new ProbeField(grid, 'test', bytes)).toThrow('Damaged')
    bytes[3]++
    expect(() => new ProbeField(grid, 'test', bytes)).toThrow('Invalid')
  })

  it('berechnet reflektiertes Licht nur auf der beleuchteten Wandseite', () => {
    const input = {
      grid: { ...grid, barriers: [wall] },
      albedo: { floor: 0.5, wall: 0.5, roof: 0.5 },
      lights: [{ x: 1, y: 3, z: 2, color: 0xff0000, power: 12, range: 8 }],
      revision: 'room',
    }
    const values = bakeIrradiance(levels[2], input)
    expect(values[0]).toBeGreaterThan(0)
    expect(values[1]).toBe(0)
    for (let i = 3; i < values.length; i += 6) expect(values[i]).toBe(0)
    input.grid.barriers = []
    expect(bakeIrradiance(levels[2], input)[3]).toBeGreaterThan(0)
    input.albedo.floor = 0
    input.albedo.roof = 0
    expect(bakeIrradiance(levels[2], input).every(n => n === 0)).toBe(true)
  })

  it('verwendet eindeutige Dateien für alle zwölf Karten und trennt beide schaltbaren Bürofelder', () => {
    expect(new Set([...maps, ...levels].map(bakeId)).size).toBe(12)
    const classic = bakeInputs(levels[0])
    expect(classic.lights.some(l => l.x === 9 && l.z === 14.67)).toBe(false)
    const altered = structuredClone(office)
    const c = altered.campaign
    const dynamic = c.lights.filter(l => switchablePanel(c.id, l.mount))
    expect(dynamic.map(l => l.mount)).toEqual(['28/light/0/1.5'])
    expect(campaignLamps(c).filter(l => l.switchable)).toHaveLength(1)
    const file = bakeLevel(office)
    dynamic[0].power *= 2
    expect(bakeLevel(altered)).toEqual(file)
    c.lights[0].power *= 2
    const { grid, revision } = bakeInputs(altered)
    expect(() => new ProbeField(grid, revision, file)).toThrow('Stale')
  })

  it('lädt den Bake vor der Szene und trennt im Office direkte und schaltbare Anteile', async () => {
    const level = structuredClone(office)
    const data = bakeLevel(level)
    const request = vi.fn(async () => new Response(Uint8Array.from(data)))
    vi.stubGlobal('fetch', request)
    const lamps = campaignLamps(level.campaign)
    const fallback = new Lighting(level, lamps)
    const previous = fallback.sample(3.75, 0.79, 36.79).clone()
    const field = await loadLightingBake(level)
    expect(request).toHaveBeenCalledWith('/lighting/office-01.rlp', expect.anything())
    expect(field).toBeInstanceOf(ProbeField)
    expect(await loadLightingBake(level)).toBe(field)
    expect(request).toHaveBeenCalledTimes(1)
    const lighting = new Lighting(level, lamps)
    expect(lighting.sample(3.75, 0.79, 36.79).equals(previous)).toBe(false)
    expect(lighting.extra).toEqual(fallback.extra)
    expect(lighting.extra.b).toBeGreaterThan(0)
  })

  it('verwendet bei alten Daten die Grundbeleuchtung und verwirft abgebrochene Anfragen', async () => {
    const level = structuredClone(levels[1])
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(bakeLevel(levels[0]))))
    await expect(loadLightingBake(level)).resolves.toBeUndefined()
    const controller = new AbortController()
    vi.stubGlobal('fetch', async () => {
      controller.abort()
      return new Response(Uint8Array.from(bakeLevel(level)))
    })
    await expect(loadLightingBake(level, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(lightingBake(level)).toBeUndefined()
  })
})
