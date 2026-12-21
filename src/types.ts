import type { Rect } from '@engine/geometry'
export type { Rect } from '@engine/geometry'
import type { Campaign } from './campaign'
export type Pose = { x: number; z: number; yaw: number; pitch: number; crouch: number }
export type Place = 'office' | 'airport' | 'tunnels'
export type Prop = Rect & {
  kind:
    | 'desk'
    | 'copier'
    | 'cooler'
    | 'shredder'
    | 'cabinet'
    | 'chair'
    | 'bench'
    | 'pillar'
    | 'counter'
    | 'cart'
    | 'sizer'
    | 'pump'
    | 'crate'
    | 'plant'
  yaw: number
}
export type Level = {
  campaign?: Campaign
  id: Place
  name: string
  time: string
  seed: number
  version: number
  width: number
  depth: number
  ceiling: number
  start: Pose
  exit: Pose
  walls: Rect[]
  obstacles: Prop[]
  lowCeilings?: (Rect & { clearance: number })[]
}
export type Options = {
  quality: import('@engine/lighting').Quality
  sound: boolean
  footsteps: boolean
  developer: boolean
  calm: boolean
  sensitivity: number
  fov: number
  bob: number
}
