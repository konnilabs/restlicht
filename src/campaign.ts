import type { Point } from '@engine/geometry'
export type { Point } from '@engine/geometry'
import type { Level, Place, Rect } from './types'

export type ModelId = keyof typeof import('../public/assets/models/manifest.json').models
export type Room = Rect & { id: number; zone: string; landmark?: string }
export type Portal = Rect & { a: number; b: number; height?: number }
export type Wall = Rect & { id: string; surface: 'solid' | 'glass' | 'window' | 'upright' }
export type Instance = Point & {
  id: string
  room: number
  role: string
  model: ModelId
  origin: 'blender'
  lods: ModelId[]
  y: number
  yaw: number
  scale: number
  mount: string
  variant?: string
  parent?: string
}
export type LightAnchor = Point & {
  y: number
  mount: string
  color: number
  power: number
  range: number
  recessed?: boolean
}
export type Campaign = {
  id: string
  title: string
  slot: number
  difficulty: string
  revision: string
  schema: number
  generator: number
  rules: number
  inventory: string
  rooms: Room[]
  portals: Portal[]
  spawn: number
  goal: number
  instances: Instance[]
  lights: LightAnchor[]
  trigger: Rect
}
export type CampaignLevel = Omit<Level, 'walls'> & { campaign: Campaign; walls: Wall[] }
export type CatalogEntry = Pick<Campaign, 'id' | 'title' | 'slot' | 'difficulty' | 'revision'> & {
  theme: Place
  version: number
  seed: number
  file: string
  sha256: string
}
export type Catalog = { schema: number; levels: CatalogEntry[] }
