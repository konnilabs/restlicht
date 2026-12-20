import { clearAt, EXIT_HALF_WIDTH, eyeHeight, RADIUS } from './sim'
import type { Point } from './campaign'
import type { Level, Pose, Rect } from './types'

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z)
const bearing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)
const between = (a: Point, b: Point, t: number) => ({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) })
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x))

// Reject a swept disk against nearby boxes. Test the segment itself by its
// separating axes, then both endpoints and the four rounded corner contacts.
function clear(a: Point, b: Point, walls: Rect[], radius = RADIUS) {
  if (!clearAt(walls, a.x, a.z, radius) || !clearAt(walls, b.x, b.z, radius)) return false
  const dx = b.x - a.x,
    dz = b.z - a.z
  const length2 = dx * dx + dz * dz
  if (length2 < 1e-14) return true
  const mx = (a.x + b.x) / 2,
    mz = (a.z + b.z) / 2
  for (const r of walls) {
    const x = Math.abs(r.x - mx) - (r.w + Math.abs(dx)) / 2
    const z = Math.abs(r.z - mz) - (r.d + Math.abs(dz)) / 2
    if (x >= radius || z >= radius) continue
    const normal = Math.abs((r.x - mx) * dz - (r.z - mz) * dx)
    if (x <= 0 && z <= 0 && normal * 2 <= Math.abs(dx) * r.d + Math.abs(dz) * r.w) return false
    for (let i = 0; i < 4; i++) {
      const u = r.x - a.x + (i & 1 ? r.w : -r.w) / 2
      const v = r.z - a.z + (i & 2 ? r.d : -r.d) / 2
      const t = u * dx + v * dz
      if (t > 0 && t < length2 && (u * dz - v * dx) ** 2 < (radius ** 2 - 1e-10) * length2) return false
    }
  }
  return true
}

// Independent camera with one corner of look-ahead. There is no destination,
// solve step, input injection, clock or interaction with the current run.
export class CameraTour {
  readonly pose: Pose
  private readonly walls: Rect[]
  private readonly restingCrouch: number
  private readonly phase: number
  private readonly track: (Point & { brake?: boolean })[] = []
  private readonly recent: Point[] = []
  private readonly crossings = new Map<number, number>()
  private anchor: Point
  private heading: number
  private time = 0
  private turn = 0
  private speed = 0
  private stoppingDistance = Infinity

  constructor(
    private readonly level: Level,
    initial: Pose,
    private readonly rng: () => number = Math.random
  ) {
    this.pose = { ...initial }
    this.phase = this.rng() * Math.PI * 2
    this.heading = initial.yaw
    this.anchor = { x: initial.x, z: initial.z }
    const { exit, campaign } = level
    // Keep a low camera when launched inside a crawlspace. Otherwise ease
    // back to standing and avoid passages that would require ducking.
    const low = (level.lowCeilings ?? []).filter((r) => r.clearance < 1.8)
    this.restingCrouch = clearAt(low, initial.x, initial.z) ? 0 : initial.crouch
    const height = eyeHeight(this.restingCrouch) + 0.18
    this.walls = [...level.walls, ...level.obstacles, ...low.filter((r) => r.clearance + 1e-9 < height)]
    const threshold = campaign?.trigger ?? { x: exit.x, z: exit.z - 0.2, w: 2 * EXIT_HALF_WIDTH, d: 0.4 }
    // A tour can begin with the player's toes inside the trigger. Withdraw
    // along the clear approach before treating the threshold as a solid.
    if (!clearAt([threshold], initial.x, initial.z)) {
      const away = { x: initial.x, z: exit.z + 0.88 }
      if (clear(this.anchor, away, this.walls)) {
        this.anchor = away
        this.track.push({ ...away, brake: true })
        this.heading = Math.PI
      }
    }
    this.walls.push(threshold)
    this.recent.push(this.anchor)
    this.anchor = this.choose(this.anchor)
  }

  private choose(a: Point): Point {
    const c = this.level.campaign
    const room = c?.rooms.find((r) => Math.abs(r.x - a.x) <= r.w / 2 && Math.abs(r.z - a.z) <= r.d / 2)
    const reach = room ? Math.max(8, room.w + 1, room.d + 1) : 8
    const walls = this.walls.filter(
      (r) => Math.abs(r.x - a.x) < reach + r.w / 2 && Math.abs(r.z - a.z) < reach + r.d / 2
    )
    let target: Point | undefined
    let best = -Infinity
    let edge = -1
    if (c) {
      // Only local openings. Prefer less travelled branches and preserve
      // forward momentum through junctions. Dead ends allow a return trip.
      if (room && distance(a, room) > 0.35 && clear(a, room, walls)) target = room
      else if (room) {
        for (const [i, p] of c.portals.entries()) {
          if (p.a !== room.id && p.b !== room.id) continue
          const next = c.rooms[p.a === room.id ? p.b : p.a]
          if (!clear(a, next, walls, 0.45)) continue
          const returning = this.recent.length > 1 && distance(next, this.recent.at(-2)!) < 0.5
          const score =
            this.rng() +
            0.48 * Math.cos(bearing(a, next) - this.heading) -
            1.35 * (this.crossings.get(i) ?? 0) -
            (returning ? 6 : 0)
          if (score > best) {
            best = score
            target = next
            edge = i
          }
        }
      }
    }
    if (edge >= 0) this.crossings.set(edge, (this.crossings.get(edge) ?? 0) + 1)
    // Classic layouts and arbitrary starts between furniture have no
    // guaranteed centreline. Sample short local sightlines, keeping distance
    // from recent camera positions and leaving space before each wall.
    if (!target) {
      for (let i = 0; i < 32; i++) {
        const angle = (i * Math.PI) / 16
        const dx = -Math.sin(angle),
          dz = -Math.cos(angle)
        const point = (d: number) => ({ x: a.x + d * dx, z: a.z + d * dz })
        let lo = 0,
          hi = 7
        for (let k = 0; k < 9; k++) {
          const mid = (lo + hi) / 2
          if (clear(a, point(mid), walls)) lo = mid
          else hi = mid
        }
        if (lo < 0.06) continue
        const q = point(lo * (0.66 + 0.18 * this.rng()))
        const fresh = Math.min(4, ...this.recent.map((p) => distance(p, q)))
        const margin = clear(a, q, walls, 0.52) ? 1 : clearAt(walls, q.x, q.z, 0.52) ? 0.6 : 0
        const score = fresh + 0.38 * lo + margin + this.rng() * 1.7 + 0.88 * Math.cos(angle - this.heading)
        if (score > best) {
          best = score
          target = q
        }
      }
    }
    if (!target) return a
    this.heading = bearing(a, target)
    this.recent.push(target)
    if (this.recent.length > 18) this.recent.shift()
    return target
  }

  private extend() {
    const a = this.track.at(-1) ?? this.pose
    const b = this.anchor,
      c = this.choose(b)
    this.anchor = c
    const incoming = distance(a, b),
      outgoing = distance(b, c)
    const bend = Math.cos(bearing(a, b) - bearing(b, c))
    // Cut a smooth quadratic corner only if every chord clears the solids.
    // The camera follows these same chords, never an unchecked spline.
    if (bend > -0.95 && bend < 0.999 && incoming > 0.2 && outgoing > 0.2) {
      const radius = Math.min(2.45, incoming * 0.42, outgoing * 0.36)
      const walls = this.walls.filter(
        (r) => Math.abs(r.x - b.x) < radius + 1 + r.w / 2 && Math.abs(r.z - b.z) < radius + 1 + r.d / 2
      )
      for (const f of [1, 0.55, 0.24]) {
        const p = between(b, a, (f * radius) / incoming),
          q = between(b, c, (f * radius) / outgoing)
        const curve = Array.from({ length: 25 }, (_, i) => {
          const t = i / 24
          return between(between(p, b, t), between(b, q, t), t)
        })
        if (curve.every((v, i) => !i || clear(curve[i - 1], v, walls, 0.42))) {
          this.track.push(...curve)
          return
        }
      }
    }
    if (incoming > 1e-6) this.track.push({ x: b.x, z: b.z, brake: bend < 0.99 })
  }

  private ahead(d: number) {
    let a: Point = this.pose
    const range = d
    this.stoppingDistance = Infinity
    for (let i = 0; ; i++) {
      if (i === this.track.length) this.extend()
      const b = this.track[i]
      if (!b) return a
      const length = distance(a, b)
      if (d < length) return between(a, b, d / length)
      d -= length
      if (b.brake) this.stoppingDistance = Math.min(this.stoppingDistance, range - d)
      a = b
    }
  }

  update(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return
    const steps = Math.ceil(Math.min(dt, 0.25) * 60)
    const h = Math.min(dt, 0.25) / steps
    const p = this.pose
    for (let i = 0; i < steps; i++) {
      this.time += h
      const t = this.time,
        phase = this.phase
      const look = this.ahead(1.95)
      const aim = bearing(p, look) + 0.13 * Math.sin(0.52 * t + phase) + 0.05 * Math.sin(0.97 * t)
      const delta = Math.atan2(Math.sin(aim - p.yaw), Math.cos(aim - p.yaw))
      this.turn += (clamp(2.9 * delta, 1.48) - this.turn) * (1 - Math.exp(-7 * h))
      p.yaw += this.turn * h
      const pitch = -0.045 + 0.092 * Math.sin(t * 0.38 + phase) + 0.035 * Math.sin(t * 0.72)
      p.pitch += clamp(1.45 * (pitch - p.pitch), 0.68) * h
      p.crouch = Math.max(this.restingCrouch, p.crouch - h * 0.95)
      const pace = (1.68 + 0.24 * Math.sin(t * 0.33 + phase)) * Math.max(0.1, Math.cos(delta))
      this.speed += (pace - this.speed) * (1 - Math.exp(-3.4 * h))
      // Brake into a reversal instead of changing direction at cruising speed.
      this.speed = Math.min(this.speed, Math.max(0.03, Math.sqrt(2.4 * this.stoppingDistance)))
      let travel = this.speed * h
      while (travel > 0 && this.track.length) {
        const next = this.track[0],
          gap = distance(p, next)
        if (gap > travel) {
          p.x += ((next.x - p.x) * travel) / gap
          p.z += ((next.z - p.z) * travel) / gap
          break
        }
        p.x = next.x
        p.z = next.z
        this.track.shift()
        travel -= gap
      }
    }
  }
}
