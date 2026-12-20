import { diskClear } from '@engine/geometry'
import type { Level, Pose, Rect } from './types'
import type { CatalogEntry } from './campaign'

export const RADIUS = 0.3
export const SPEED = 3.1
const TURN_SPEED = 2.25
export const EXIT_HALF_WIDTH = 1.21
const CROUCH_SECONDS = 0.23
const HEAD = 0.18

export function eyeHeight(crouch: number): number {
  return 1.62 - 0.6 * crouch
}

// forward/right/turn are axes. lookX/Y are relative angles (right/down in radians).
export type Command = { forward: number; right: number; turn: number; lookX: number; lookY: number; crouch?: boolean }
export const IDLE: Command = { forward: 0, right: 0, turn: 0, lookX: 0, lookY: 0 }

type Store = Pick<Storage, 'getItem' | 'setItem'> | null
const temporary = new Map<string, string>()
const fallback: Store = {
  getItem(key) {
    if (temporary.has(key)) return temporary.get(key)!
    try {
      return globalThis.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key, value) {
    try {
      globalThis.localStorage.setItem(key, value)
      temporary.delete(key)
    } catch {
      temporary.set(key, value)
    }
  },
}
function browserStore(): Store {
  return fallback
}

function scoreKey(level: Level | CatalogEntry) {
  const entry = 'revision' in level ? level : level.campaign
  if (entry) return `restlicht:best:campaign:${entry.id}:${entry.revision}`
  return `restlicht:best:${level.id}:${level.seed}:${level.version}`
}

export function bestTime(level: Level | CatalogEntry, storage: Store = browserStore()): number | null {
  try {
    const time = Number(storage?.getItem(scoreKey(level)))
    if (Number.isFinite(time) && time > 0) return time
  } catch {
    /* Storage may be disabled in a private tab. */
  }
  return null
}

export function formatTime(ms: number | null): string {
  if (ms === null) return '––:––,––'
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return `${pad(ms / 60000)}:${pad((ms / 1000) % 60)},${pad((ms / 10) % 100)}`
}

export function clearAt(solids: Rect[], x: number, z: number, radius = RADIUS) {
  return diskClear(solids, x, z, radius)
}

export class Game {
  readonly level: Level
  readonly solids: Rect[]
  pose: Pose
  mode: 'play' | 'map' | 'pause' | 'result' = 'play'
  started = false
  maps = 0
  previousBest: number | null
  best: number | null
  record = false

  private readonly storage: Store
  private readonly now: () => number
  private readonly lowCeilings: NonNullable<Level['lowCeilings']>
  private readonly barriers: (Rect & { clearance?: number })[]
  private crouchPhase = 0
  private pausedFrom: 'play' | 'map' = 'play'
  private vx = 0
  private vz = 0
  private lastFrame: number
  private since = 0
  private held = 0

  constructor(level: Level, storage: Store = browserStore(), now = () => performance.now()) {
    this.level = level
    this.solids = [...level.walls, ...level.obstacles]
    this.lowCeilings = (level.lowCeilings ?? []).filter((c) => c.clearance < eyeHeight(0) + HEAD)
    this.barriers = this.lowCeilings.length ? [...this.solids, ...this.lowCeilings] : this.solids
    this.pose = { ...level.start }
    this.storage = storage
    this.now = now
    this.lastFrame = now()
    this.best = this.previousBest = bestTime(level, storage)
  }

  // Real elapsed time is independent of the physics budget. Include time reading the map.
  get elapsed(): number {
    if (!this.started || this.mode === 'pause' || this.mode === 'result') return this.held
    return this.held + Math.max(this.now(), this.lastFrame) - this.since
  }

  private begin(now: number) {
    if (this.started) return
    this.started = true
    this.since = now
  }

  private stopMoving() {
    this.vx = this.vz = 0
    this.lastFrame = this.now()
  }

  toggleMap() {
    if (this.mode === 'play') {
      this.begin(this.now())
      this.maps++
      this.mode = 'map'
    } else if (this.mode === 'map') this.mode = 'play'
    else return
    this.stopMoving()
  }

  pause() {
    if (this.mode !== 'play' && this.mode !== 'map') return
    this.held = this.elapsed
    this.pausedFrom = this.mode
    this.mode = 'pause'
    this.stopMoving()
  }

  resume() {
    if (this.mode !== 'pause') return
    this.mode = this.pausedFrom
    this.stopMoving()
    this.since = this.lastFrame
  }

  restart() {
    this.pose = { ...this.level.start }
    this.crouchPhase = 0
    this.mode = 'play'
    this.started = this.record = false
    this.held = this.maps = 0
    this.previousBest = this.best = bestTime(this.level, this.storage) ?? this.best
    this.stopMoving()
  }

  private finish() {
    this.held = this.elapsed
    this.mode = 'result'
    this.stopMoving()
    this.record = this.best === null || this.held < this.best
    if (!this.record) return
    this.best = this.held
    try {
      this.storage?.setItem(scoreKey(this.level), String(this.best))
    } catch {
      /* Still keep the score for this session. */
    }
  }

  step(input: Command, now = this.now()) {
    if (this.mode !== 'play') return
    // At most a quarter second of motion on a stalled frame. Each substep travels
    // less than 3 cm, so even a paper-thin wall can't be crossed between contacts.
    const dt = this.started ? Math.min(0.25, Math.max(0, now - this.lastFrame) / 1000) : 0
    this.advance(input, dt, now)
  }

  // Browser physics uses the engine tick. step() remains the time-sampled entry for
  // the existing offline route analyzer. Both use the same integrator and scoring.
  fixed(input: Command, seconds: number, sampledAt = this.now()) {
    // All catch-up ticks from the frame that started the clock predate the first input.
    if (this.mode !== 'play') return false
    const integrate = this.started && sampledAt > this.since
    this.advance(input, integrate ? seconds : 0, sampledAt)
    return integrate
  }

  private advance(input: Command, dt: number, now: number) {
    this.lastFrame = Math.max(this.lastFrame, now)
    const { forward, right, turn, lookX, lookY, crouch = false } = input
    if (forward || right || turn || lookX || lookY || crouch) this.begin(this.lastFrame)
    const p = this.pose
    p.yaw -= lookX
    p.pitch = Math.max(-1.38, Math.min(1.38, p.pitch - lookY))
    const target = crouch ? 1 : 0
    if (!dt || (this.crouchPhase === target && !turn && !forward && !right && !this.vx && !this.vz)) return

    const steps = Math.ceil(120 * dt)
    const h = dt / steps
    const blend = 1 - Math.exp(-14 * h)
    const speed = SPEED / Math.max(1, Math.hypot(forward, right))
    for (let i = 0; i < steps; i++) {
      if (this.crouchPhase !== target) this.changeStance(crouch, h)
      p.yaw -= turn * TURN_SPEED * h
      const sin = Math.sin(p.yaw),
        cos = Math.cos(p.yaw)
      this.vx += ((right * cos - forward * sin) * speed - this.vx) * blend
      this.vz += ((-right * sin - forward * cos) * speed - this.vz) * blend
      if (Math.abs(this.vx) + Math.abs(this.vz) < 1e-5) {
        this.vx = this.vz = 0
        continue
      }

      const oldX = p.x,
        oldZ = p.z
      this.move(h * (1 - 0.5 * p.crouch))
      // Enter the reserved trigger from the south. The classic lamellae use the same threshold.
      const { exit, campaign } = this.level
      const threshold = campaign ? campaign.trigger.z + campaign.trigger.d / 2 : exit.z
      if (oldZ >= threshold && p.z < threshold) {
        const crossing = oldX + ((p.x - oldX) * (oldZ - threshold)) / (oldZ - p.z)
        const x = campaign ? campaign.trigger.x : exit.x
        const half = campaign ? campaign.trigger.w / 2 : EXIT_HALF_WIDTH
        // A tangent slide along either jamb can round a few ulps outside the opening.
        if (Math.abs(crossing - x) <= half - RADIUS + 1e-7) {
          this.finish()
          return
        }
      }
    }
  }

  private changeStance(crouch: boolean, dt: number) {
    const p = this.pose
    // On release, wait until the entire player circle has cleared the opening.
    if (!crouch && !clearAt(this.lowCeilings, p.x, p.z)) return
    const t = this.crouchPhase + (crouch ? dt : -dt) / CROUCH_SECONDS
    this.crouchPhase = t < 1e-9 ? 0 : t > 1 - 1e-9 ? 1 : t
    const phase = this.crouchPhase
    p.crouch = phase * phase * (3 - 2 * phase)
  }

  private move(h: number) {
    const p = this.pose
    const height = eyeHeight(p.crouch) + HEAD
    let x = p.x + this.vx * h,
      z = p.z + this.vz * h
    // Project the circle out of each contact and remove only inward velocity.
    // Revisit corners where resolving one face can push the circle into another.
    for (let pass = 0; pass < 4; pass++) {
      let blocked = false
      for (const r of this.barriers) {
        if (r.clearance !== undefined && height <= r.clearance + 1e-9) continue
        const dx = x - Math.min(r.x + r.w / 2, Math.max(r.x - r.w / 2, x))
        const dz = z - Math.min(r.z + r.d / 2, Math.max(r.z - r.d / 2, z))
        const d2 = dx * dx + dz * dz
        if (d2 >= RADIUS * RADIUS - 1e-10) continue
        if (d2 === 0) return
        const d = Math.sqrt(d2)
        const nx = dx / d,
          nz = dz / d
        x += nx * (RADIUS - d)
        z += nz * (RADIUS - d)
        const inward = Math.min(0, this.vx * nx + this.vz * nz)
        this.vx -= inward * nx
        this.vz -= inward * nz
        blocked = true
      }
      if (!blocked) {
        p.x = x
        p.z = z
        return
      }
    }
    // No stable contact in a narrow wedge. Retain the last safe position.
    this.vx = this.vz = 0
  }
}
