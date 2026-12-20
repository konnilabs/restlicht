import type { Pose } from './types'

export type CameraMode = 'play' | 'tour' | 'preview'

// A half-cycle (π radians) is one step, at any walking speed.
export const GAIT_RADIANS_PER_METRE = 1.71

// The same footfall drives sound, bobbing and water ripples. Only the view
// amplitude depends on the bobbing slider. Distances are in world metres.
export class Gait {
  phase = 0
  amount = 0
  private lastX = NaN
  private lastZ = NaN

  reset() {
    this.phase = this.amount = 0
    this.lastX = this.lastZ = NaN
  }

  advance(p: Pose, dt: number, bob: number, mode: CameraMode) {
    const delta = Math.hypot(p.x - this.lastX, p.z - this.lastZ)
    this.lastX = p.x
    this.lastZ = p.z
    // A simulation step can cover at most 0.775 m. Ignore cuts between views.
    const distance = mode === 'preview' ? dt * 2.7 : mode === 'play' && delta < 0.8 ? delta : 0
    const previous = Math.floor(this.phase / Math.PI)
    this.phase += distance * GAIT_RADIANS_PER_METRE
    const weight = Math.min(1, distance / Math.max(0.001, dt * 2.5)) * bob
    this.amount += (weight - this.amount) * (1 - Math.exp(-11 * dt))
    return mode === 'play' && Math.floor(this.phase / Math.PI) !== previous
  }
}
