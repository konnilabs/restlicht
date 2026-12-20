import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CampaignLevel, CatalogEntry } from '../src/campaign'
import { CatalogError, loadCatalog, loadSelected } from '../src/catalog'
import { pose } from '../src/levels'
import { office } from '../tools/levels/classics'
import { Game, IDLE, bestTime } from '../src/sim'
import type { Place } from '../src/types'

const entry = (theme: Place, slot = 1): CatalogEntry => {
  const id = theme + '-' + String(slot).padStart(2, '0')
  return {
    id,
    theme,
    slot,
    revision: '0123456789abcdef',
    seed: 2117,
    title: 'Rundgang',
    version: 1,
    difficulty: 'Leicht',
    sha256: '00'.repeat(32),
    file: '/levels/' + id + '.json',
  }
}

function course(): CampaignLevel {
  return {
    ...office(),
    version: entry('office').version,
    start: pose(3, 5),
    exit: pose(3, 2),
    obstacles: [],
    walls: [{ id: 'W0', x: 3, z: 1, w: 6, d: 0.2, surface: 'solid' }],
    campaign: {
      ...entry('office'),
      schema: 1,
      generator: 1,
      rules: 1,
      inventory: 'test',
      spawn: 0,
      goal: 0,
      rooms: [{ id: 0, x: 3, z: 3, w: 6, d: 6, zone: 'hall' }],
      portals: [],
      trigger: { x: 3, z: 1.8, w: 2.42, d: 0.4 },
      instances: [
        {
          id: 'E',
          room: 0,
          role: 'exit',
          model: 'exit',
          origin: 'blender',
          lods: ['exit'],
          x: 3,
          y: 0,
          z: 2,
          yaw: 0,
          scale: 1,
          mount: 'W0',
        },
      ],
      lights: [{ x: 3, y: 1.3, z: 2.27, mount: 'E', color: 0x68fff4, power: 10, range: 5 }],
    },
  }
}

const index = [entry('tunnels'), entry('airport'), entry('office', 2), entry('office')]
afterEach(() => vi.unstubAllGlobals())

describe('Katalog und gezielter Download', () => {
  it('sortiert unabhängig von der Dateireihenfolge und verlangt die Prüfsumme nur der ausgewählten Karte', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ schema: 1, levels: index }))
      .mockResolvedValueOnce(Response.json(course()))
    vi.stubGlobal('fetch', get)
    const entries = await loadCatalog()
    expect(entries.map((e) => e.id)).toEqual(['office-01', 'office-02', 'airport-01', 'tunnels-01'])
    expect(get).toHaveBeenCalledTimes(1)
    expect(get.mock.calls[0][0]).toBe('/levels/index.json')
    const signal = new AbortController().signal
    const level = await loadSelected(entries[0], signal)
    expect(level.campaign.id).toBe('office-01')
    expect(get).toHaveBeenCalledTimes(2)
    expect(get.mock.calls[1]).toEqual([
      '/levels/office-01.json',
      {
        cache: 'no-cache',
        signal,
        integrity: 'sha256-' + Buffer.alloc(32).toString('base64'),
      },
    ])
  })

  it('lehnt doppelte oder fehlende Themen, externe Quellen und fehlende Prüfsummen ab', async () => {
    for (const levels of [
      [...index, entry('office')],
      index.slice(1),
      [...index, { ...entry('office', 3), file: 'https://other.invalid/example.json' }],
      [...index, { ...entry('airport', 2), sha256: '' }],
    ]) {
      vi.stubGlobal('fetch', async () => Response.json({ schema: 1, levels }))
      await expect(loadCatalog()).rejects.toThrow(CatalogError)
    }
  })

  it('meldet falsche Revisionen, leere Szenen und fehlende Dateien als Kartenfehler', async () => {
    const revised = course()
    revised.campaign.revision = 'abcdef0123456789'
    for (const response of [
      Response.json(revised),
      Response.json({ ...course(), walls: [] }),
      new Response(null, { status: 404 }),
    ]) {
      vi.stubGlobal('fetch', async () => response)
      await expect(loadSelected(entry('office'))).rejects.toThrow('Die Karte „Rundgang“')
    }
  })
})

describe('Bestzeiten der Kampagne', () => {
  it('trennt Karten und Grundrisse von den Klassikern und behält Zeiten bei Materialupdates', () => {
    const storage = new Map<string, string>([['restlicht:best:office:2117:1', '10100'], ['restlicht:best:office:2117:2', '12345']])
    const store = { getItem: (key: string) => storage.get(key) ?? null, setItem: storage.set.bind(storage) }
    const level = course()
    let now = 0
    const game = new Game(level, store, () => now)
    expect(game.best).toBeNull()
    for (let i = 0; i < 80; i++) game.step({ ...IDLE, forward: 1 }, (now += 20))
    expect(game.mode).toBe('result')
    expect(game.best).toBeGreaterThan(0)
    expect(bestTime(entry('office'), store)).toBe(game.elapsed)
    expect(bestTime(office(), store)).toBe(12345)
    expect(bestTime({ ...office(), version: 1 }, store)).toBe(10100)
    expect(bestTime(entry('office', 2), store)).toBeNull()
    expect(bestTime({ ...entry('office'), revision: 'abcdef0123456789' }, store)).toBeNull()
    expect(bestTime({ ...entry('office'), version: 2, sha256: 'aa'.repeat(32) }, store)).toBe(game.elapsed)
    game.restart()
    expect(game.previousBest).toBe(game.best)
    expect(game.elapsed).toBe(0)
  })
})
