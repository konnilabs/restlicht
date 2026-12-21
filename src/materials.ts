import { defineMaterials, surfaceQuery, type StepProfile } from '@engine/materials'
import data from './materials.json'
import { inWaterFilm } from './standingWater'
import type { Finish } from './textures'
import type { Level, Place, Rect } from './types'

const profiles = defineMaterials(data)
type MaterialId = keyof typeof profiles
type Profile = typeof profiles[MaterialId]

// The same floor selection is used by both level builders and by audio.
const floors = { office: 'carpet', airport: 'terrazzo', tunnels: 'wet' } as const satisfies Record<Place, Finish>
export const floorFinish = (place: Place) => floors[place]
export const finishProfile = (kind: Finish | 'plain') => profiles[kind]
export const waterFilm = profiles.waterFilm

// Override only known slots. Art-directed values in other GLB slots stay intact.
export const materialSlots = {
  DeskLaminate: 'laminate',
  DeskSteel: 'metal',
  MugGlaze: 'ceramic',
  MugTrim: 'ceramic',
  ChairFabric: 'fabric',
  StationGlass: 'screen',
  StationMetal: 'metal',
  BenchAlloy: 'metal',
  BenchVinyl: 'vinyl',
  SizerAlloy: 'metal',
  GateMetal: 'metal',
  DrainCast: 'drain',
  DrainIron: 'drain',
  DrainSteel: 'metal',
  ValveBrass: 'brass',
  CondensateBrass: 'brass',
  HoseBrass: 'brass',
} as const satisfies Record<string, MaterialId>
export function modelProfile(slot: string): Profile | undefined {
  if (!Object.hasOwn(materialSlots, slot)) return undefined
  return profiles[materialSlots[slot as keyof typeof materialSlots]]
}

// The openings cut into the concrete and the audio query use the same bounds.
// The GLB has an additional 10 mm lip overlapping the floor on each side.
const puddleDrain = { x: 20.7, z: 26.9, w: 0.94, d: 0.54 }
export const drains: Rect[] = [
  puddleDrain,
  { ...puddleDrain, x: 16.32, z: 19.9 },
  { ...puddleDrain, x: 2.3, z: 20 },
]
export const classicTunnelsSurface = surfaceQuery(profiles.wet, [
  { surface: waterFilm, contains: inWaterFilm },
  {
    surface: profiles.drain,
    contains: (x, z) => drains.some(r => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2),
  },
])

export function surfaceAt(level: Pick<Level, 'id' | 'campaign'>, x: number, z: number) {
  if (level.id === 'tunnels' && !level.campaign) return classicTunnelsSurface(x, z)
  return finishProfile(floorFinish(level.id))
}

export function stepProfile(surface: Profile): StepProfile {
  if (!surface.step) throw Error('Missing footstep profile: ' + surface.id)
  return surface.step
}

export function floorSounds(level: Level | Place) {
  if (typeof level === 'string') return [stepProfile(finishProfile(floorFinish(level)))]
  const sounds = [stepProfile(finishProfile(floorFinish(level.id)))]
  if (level.id === 'tunnels' && !level.campaign) sounds.push(stepProfile(waterFilm), stepProfile(profiles.drain))
  return sounds
}
