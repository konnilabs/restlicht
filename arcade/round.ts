export type Point = { x: number; z: number }
export type Control = 'pause' | 'resume' | 'restart'
export type Score = { points: number; paused: boolean }
export type Hud = { set(score: Score): void; dispose(): void }

export const keys = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const
export type Key = (typeof keys)[number]
const limit = (n: number, bound: number) => Math.min(bound, Math.max(-bound, n))
export const crystals = [
  [3, 0, 0xff478f], [-4, -2, 0x3feeee], [0, -2.6, 0xffb540], [4.6, -2.4, 0x9981ff],
  [-2.4, 0.3, 0x9981ff], [-4.6, 2.4, 0xffb540], [0.8, 2.5, 0x3feeee], [4.5, 2, 0xffb540],
] as const

export class Round {
  x = 0
  z = 0
  points = 0
  time = 0
  target?: Point
  collected = crystals.map(() => false)

  step(dt: number, { x, z }: Point, target?: Point) {
    this.time += dt
    if (target) this.target = { x: limit(target.x, 5.55), z: limit(target.z, 3.55) }
    if (x || z) this.target = undefined
    else if (this.target) {
      x = this.target.x - this.x
      z = this.target.z - this.z
      if (Math.hypot(x, z) < 0.01) this.target = undefined
    }
    const distance = Math.hypot(x, z)
    const step = distance > 0 ? Math.min(1, 5 * dt / distance) : 0
    this.x = limit(this.x + x * step, 5.55)
    this.z = limit(this.z + z * step, 3.55)
    crystals.forEach(([cx, cz], i) => {
      if (!this.collected[i] && Math.hypot(cx - this.x, cz - this.z) <= 0.62) {
        this.points++
        this.collected[i] = true
      }
    })
    // Leave the last pickup empty until the player has moved away.
    if (this.collected.every(Boolean) && crystals.every(([cx, cz]) => Math.hypot(cx - this.x, cz - this.z) > 0.8))
      this.collected.fill(false)
  }
}
