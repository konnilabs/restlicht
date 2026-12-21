import { ProbeField, type LightBarrier, type ProbeLayout } from '@engine/lighting'
import { airportLights, exitLight, officeLights, stripHalfLength, tunnelLights, type Fixture } from './classicLamps'
import dimensions from './lighting.json'
import materials from './materials.json'
import { finishProfile, floorFinish } from './materials'
import type { Level } from './types'

/** One shared rule keeps the preview panel out of the static light field. */
export function switchablePanel(id: string, mount: string) {
  return id === 'office-01' && mount === '28/light/0/1.5'
}

function fixedLights(level: Level): Fixture[] {
  const c = level.campaign
  if (c) {
    const strips = new Map(c.instances.filter(i => i.model === 'lightstrip').map(i => [i.id, i.scale]))
    return c.lights.filter(l => !switchablePanel(c.id, l.mount)).map(l => ({
      x: l.x, y: l.y, z: l.z, range: l.range, power: l.power, color: l.color, recessed: l.recessed,
      stripHalf: (strips.get(l.mount) ?? 0) * stripHalfLength,
    }))
  }
  const rig = level.id === 'office' ? officeLights(level) : level.id === 'airport' ? airportLights() : tunnelLights(level)
  return [...rig.lamps.filter(l => !l.switchable), exitLight(level)]
}

export function bakeId(level: Level) {
  return level.campaign?.id ?? 'classic-' + level.id
}

/** Source of truth shared by the compiler and cache validation. No bake algorithm lives in the game. */
export function bakeInputs(level: Level) {
  const { campaign, width, depth, ceiling: height, id } = level
  const barriers: LightBarrier[] = []
  for (const w of level.walls) {
    if ('surface' in w && w.surface === 'glass') continue
    barriers.push({ x: w.x, z: w.z, w: w.w, d: w.d, bottom: 0 })
  }
  for (const p of campaign?.portals ?? []) {
    if (p.height !== undefined && p.height < height)
      barriers.push({ x: p.x, z: p.z, w: p.w, d: p.d, bottom: p.height })
  }
  for (const p of level.lowCeilings ?? []) barriers.push({ x: p.x, z: p.z, w: p.w, d: p.d, bottom: p.clearance })
  if (!campaign && id === 'office') barriers.push({ x: 9, z: 13, w: 2.12, d: 0.21, bottom: 2.34 })
  if (!campaign && id === 'airport') barriers.push({ x: 7.5, z: 19, w: 15.24, d: 38, bottom: 3.82 })

  // Fit an integer number of probe columns in each campaign module. No centre falls on a seam.
  const pitch = !campaign ? 1 : id === 'airport' ? 2 : 1.5
  const grid: ProbeLayout = {
    width, depth, height,
    nx: Math.ceil(width / pitch), nz: Math.ceil(depth / pitch), ny: id === 'airport' ? 4 : 3,
    barriers,
  }
  const lights = fixedLights(level)
  const albedo = {
    floor: finishProfile(floorFinish(id)).light.albedo,
    roof: finishProfile(id === 'office' ? 'ceiling' : id === 'airport' ? 'metal' : 'concrete').light.albedo,
    wall: finishProfile(id === 'tunnels' ? 'concrete' : 'plaster').light.albedo,
  }
  // Bump when changing the diffuse solver. A lighting-only revision cannot invalidate a best time.
  const solver = 2
  const revision = JSON.stringify([solver, bakeId(level), materials.version, dimensions, albedo, lights])
  return { grid, lights, albedo, revision }
}

const loaded = new WeakMap<Level, ProbeField>()

/** The synchronous render path reads only the already validated field for this exact level object. */
export function lightingBake(level: Level) {
  return loaded.get(level)
}

/** Optional indirect light. Missing or stale bakes preserve the existing direct lighting. */
export async function loadLightingBake(level: Level, signal?: AbortSignal): Promise<ProbeField | undefined> {
  signal?.throwIfAborted()
  const cached = loaded.get(level)
  if (cached) return cached
  const path = '/lighting/' + encodeURIComponent(bakeId(level)) + '.rlp'
  try {
    const response = await fetch(path, { signal, cache: 'no-cache' })
    if (!response.ok) throw Error('HTTP ' + response.status)
    const bytes = new Uint8Array(await response.arrayBuffer())
    signal?.throwIfAborted()
    const { grid, revision } = bakeInputs(level)
    const field = new ProbeField(grid, revision, bytes)
    loaded.set(level, field)
    return field
  } catch (error) {
    signal?.throwIfAborted()
    console.warn('Indirektes Licht nicht verfügbar', path, error)
    return undefined
  }
}
