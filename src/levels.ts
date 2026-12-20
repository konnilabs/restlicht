import type { Level, Pose } from './types'
import classics from './classics.json'

export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export const pose = (x: number, z: number, yaw = 0, pitch = 0): Pose => ({ x, z, yaw, pitch, crouch: 0 })

export const cartPitch = 0.47
export const levels = classics as Level[]
