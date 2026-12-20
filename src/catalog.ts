import type { CampaignLevel, Catalog, CatalogEntry } from './campaign'
import type { Rect } from './types'

export class CatalogError extends Error {}

const themes = ['office', 'airport', 'tunnels']
const validText = (value: string) => typeof value === 'string' && value.trim().length > 0
const positive = (n: number) => Number.isFinite(n) && n > 0
const rect = (r: Rect) => Number.isFinite(r.x) && Number.isFinite(r.z) && positive(r.w) && positive(r.d)

export async function loadCatalog(signal?: AbortSignal): Promise<CatalogEntry[]> {
  try {
    const response = await fetch('/levels/index.json', { signal, cache: 'no-cache' })
    if (!response.ok) throw Error()
    const { schema, levels }: Catalog = await response.json()
    if (schema !== 1 || !Array.isArray(levels) || !levels.length) throw Error()
    const ids = new Set<string>()
    for (const e of levels) {
      if (
        !themes.includes(e.theme) ||
        !Number.isSafeInteger(e.slot) ||
        e.slot < 1 ||
        e.id !== e.theme + '-' + String(e.slot).padStart(2, '0') ||
        ids.has(e.id) ||
        e.file !== '/levels/' + e.id + '.json' ||
        !validText(e.title) ||
        !validText(e.difficulty) ||
        !Number.isSafeInteger(e.seed) ||
        !Number.isSafeInteger(e.version) ||
        !/^[a-f0-9]{16}$/.test(e.revision) ||
        !/^[a-f0-9]{64}$/.test(e.sha256)
      )
        throw Error()
      ids.add(e.id)
    }
    if (!themes.every((t) => levels.some((e) => e.theme === t))) throw Error()
    return levels.sort((a, b) => themes.indexOf(a.theme) - themes.indexOf(b.theme) || a.slot - b.slot)
  } catch (cause) {
    throw new CatalogError('Die Kampagne konnte nicht geladen werden. Die Klassiker sind weiterhin spielbar.', {
      cause,
    })
  }
}

// Request integrity applies to the actual bytes, including a response from the offline worker.
// This also works on local HTTP origins where crypto.subtle may be unavailable.
export async function loadSelected(entry: CatalogEntry, signal?: AbortSignal): Promise<CampaignLevel> {
  try {
    const bytes = entry.sha256.match(/../g)!.map((pair) => parseInt(pair, 16))
    const integrity = 'sha256-' + btoa(String.fromCharCode(...bytes))
    const response = await fetch(entry.file, { integrity, signal, cache: 'no-cache' })
    if (!response.ok) throw Error()
    const level: CampaignLevel = await response.json()
    const c = level.campaign
    if (
      c.schema !== 1 ||
      c.id !== entry.id ||
      c.revision !== entry.revision ||
      c.slot !== entry.slot ||
      c.title !== entry.title ||
      c.difficulty !== entry.difficulty ||
      level.id !== entry.theme ||
      level.seed !== entry.seed ||
      level.version !== entry.version ||
      !positive(level.width) ||
      !positive(level.depth) ||
      !positive(level.ceiling) ||
      ![level.start, level.exit].every((p) => [p.x, p.z, p.yaw, p.pitch, p.crouch].every(Number.isFinite)) ||
      ![level.walls, level.obstacles, c.rooms, c.portals, c.instances, c.lights].every(Array.isArray) ||
      !c.rooms.length ||
      !c.instances.length ||
      !c.lights.length ||
      !level.walls.length ||
      !level.walls.every(rect) ||
      !level.obstacles.every(rect) ||
      !c.rooms.every(rect) ||
      !rect(c.trigger) ||
      c.instances.some(
        (i) =>
          i.origin !== 'blender' ||
          !/^[a-z0-9_]+$/.test(i.model) ||
          !positive(i.scale) ||
          ![i.x, i.y, i.z, i.yaw].every(Number.isFinite)
      )
    )
      throw Error()
    return level
  } catch (cause) {
    throw new CatalogError(
      'Die Karte „' + entry.title + '“ fehlt, ist beschädigt oder gehört zu einer anderen Version.',
      { cause }
    )
  }
}
