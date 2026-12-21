import { stripHalfLength, tubeHalfLength, tubeOffset } from './classicLamps'
import { lightingBake, switchablePanel } from './lightingBake'
import { Color } from 'three'
import type { Campaign, Portal } from './campaign'
import type { Level, Rect } from './types'

// A neutral task light next to the cooler window. The same tint drives the GLB and incident light.
export const taskLight = 0xffe6c6

export type Lamp = {
  x: number
  y: number
  z: number
  color: Color
  power: number
  range: number
  switchable: boolean
  recessed?: boolean
  stripHalf?: number
}
export function lamp(
  x: number,
  y: number,
  z: number,
  color: number,
  power: number,
  range: number,
  switchable = false
): Lamp {
  return { x, y, z, color: new Color(color), power, range, switchable }
}

// The airport light strip has a 2.88 m opal lens and a downward reflector.
// Read the fixture from the actual light anchor, keeping the exit independent.
export function campaignLamps(c: Campaign): Lamp[] {
  const fixtures = new Map(c.instances.map((i) => [i.id, i]))
  return c.lights.map((l) => {
    const source = lamp(l.x, l.y, l.z, l.color, l.power, l.range)
    source.switchable = switchablePanel(c.id, l.mount)
    if (source.switchable) source.color.setHex(taskLight)
    const fixture = fixtures.get(l.mount)
    if (fixture?.model === 'lightstrip') source.stripHalf = stripHalfLength * fixture.scale
    source.recessed = l.recessed
    return source
  })
}

// Two quadrature points per 1.05 m tube. Each casts its own visibility ray
// at build time, so door frames can shade part of a luminaire.
export function panelLamps(
  x: number,
  ceiling: number,
  z: number,
  color: number,
  power: number,
  range: number,
  switchable = false
): Lamp[] {
  const offset = tubeHalfLength / Math.sqrt(3)
  const sources: Lamp[] = []
  for (const dx of [-offset, offset])
    for (const dz of [-tubeOffset, tubeOffset])
      sources.push({ ...lamp(x + dx, ceiling - 0.076, z + dz, color, power / 4, range, switchable), recessed: true })
  return sources
}

// Segment vs. closed wall strips. The small inset avoids self-shadowing on a wall's face.
export function blocked(walls: Rect[], x: number, z: number, tx: number, tz: number) {
  const dx = 1 / (tx - x || 1e-8),
    dz = 1 / (tz - z || 1e-8)
  for (const w of walls) {
    const s = (w.x - x) * dx,
      a = (w.w / 2 - 0.003) * Math.abs(dx)
    if (s + a <= 0 || s - a >= 1) continue
    const t = (w.z - z) * dz,
      b = (w.d / 2 - 0.003) * Math.abs(dz)
    if (Math.max(0, s - a, t - b) < Math.min(1, s + a, t + b)) return true
  }
  return false
}
const windowReach = 9
type Lintel = Portal & { height: number }
function blockedByLintel(lintels: Lintel[], x: number, y: number, z: number, dx: number, dy: number, dz: number) {
  for (const p of lintels) {
    const vertical = p.w < p.d
    const t = vertical ? (p.x - x) / dx : (p.z - z) / dz
    if (
      t > 0 &&
      t < 1 &&
      y + t * dy > p.height &&
      Math.abs(vertical ? z + t * dz - p.z : x + t * dx - p.x) < Math.max(p.w, p.d) / 2
    )
      return true
  }
  return false
}
const clamp = (n: number) => Math.min(1, Math.max(0, n))
export class Lighting {
  readonly probes: ReturnType<typeof lightingBake>
  private indirect = new Color()
  readonly ambient: Color
  glazing = 0
  readonly direct = new Color()
  readonly extra = new Color()
  // Keep the vertex bake local even for hundreds of rooms. Shadow tests
  // include every wall a ray from this tile to any active lamp could hit.
  private tiles = new Map<
    number,
    { lamps: Lamp[]; lintels: Lintel[]; opaque: Rect[]; walls: Rect[]; props: Level['obstacles'] }
  >()
  private tile(x: number, z: number) {
    const i = Math.floor(x / 4),
      j = Math.floor(z / 4),
      key = i * 8192 + j
    let tile = this.tiles.get(key)
    if (!tile) {
      const dx = (b: Rect | Lamp) => Math.abs(i * 4 + 2 - b.x) - 2
      const dz = (b: Rect | Lamp) => Math.abs(j * 4 + 2 - b.z) - 2
      const lamps = this.lamps.filter((l) => dx(l) <= l.range && dz(l) <= l.range)
      const reach = lamps.reduce((a, l) => Math.max(a, l.range), this.level.id === 'airport' ? windowReach : 0)
      const near = (b: Rect) => dx(b) <= b.w / 2 + 0.68 && dz(b) <= b.d / 2 + 0.68
      const opaque = this.level.walls.filter(
        (b) => !('surface' in b && b.surface === 'glass') && dx(b) <= b.w / 2 + reach && dz(b) <= b.d / 2 + reach
      )
      const lintels = this.level.campaign!.portals.filter(
        (b): b is Lintel =>
          b.height !== undefined &&
          b.height < this.level.ceiling &&
          dx(b) <= b.w / 2 + reach &&
          dz(b) <= b.d / 2 + reach
      )
      tile = {
        lamps,
        lintels,
        opaque,
        walls: this.level.walls.filter(near),
        props: this.level.obstacles.filter(near),
      }
      this.tiles.set(key, tile)
    }
    return tile
  }
  constructor(
    public level: Level,
    public lamps: Lamp[]
  ) {
    this.probes = lightingBake(level)
    this.ambient = new Color(level.id === 'office' ? 0x566981 : level.id === 'airport' ? 0x929eab : 0x394857)
  }
  /** Select the closest unobstructed key light. Hysteresis keeps the
   * shadow projection stable when walking along the seam of two pools. */
  nearest(eye: {x:number; y:number; z:number}, current?: Lamp) {
    const {x,y,z} = eye
    const tile = this.level.campaign ? this.tile(x,z) : undefined
    let best: Lamp | undefined
    let score = Infinity
    for (const l of tile?.lamps ?? this.lamps) {
      if (l.y < 1.8) continue
      const dx=l.x-x, dz=l.z-z, dy=l.y-y
      const distance2 = dx*dx + dz*dz + dy*dy
      if (distance2 > l.range*l.range) continue
      const rank = distance2 * (current === l ? .84 : 1) * (l.switchable ? .72 : 1)
      if (rank >= score || blocked(tile?.opaque ?? this.level.walls,x,z,l.x,l.z)) continue
      if (tile && blockedByLintel(tile.lintels,x,y,z,dx,dy,dz)) continue
      score = rank
      best = l
    }
    return best
  }
  sample(x: number, y: number, z: number, nx = 0, ny = 0, nz = 0) {
    this.glazing = 0
    const { id, ceiling, campaign } = this.level
    const tile = campaign ? this.tile(x, z) : undefined
    const walls = tile?.walls ?? this.level.walls,
      obstacles = tile?.props ?? this.level.obstacles
    const out = this.direct.copy(this.ambient).multiplyScalar(ny < 0 ? 0.68 : 1)
    if (this.probes) {
      // A residual sky term survives occlusion. Replace part of the uniform fill with local bounce.
      if (this.probes.sample(x, y, z, this.indirect)) out.multiplyScalar(.65).add(this.indirect)
    }
    this.extra.setRGB(0, 0, 0)
    const flat = nx === 0 && ny === 0 && nz === 0
    for (const l of tile?.lamps ?? this.lamps) {
      const dx = l.x - x,
        dz = l.z - z,
        dy = l.y - y
      const d2 = dx * dx + dz * dz + dy * dy
      if (d2 >= l.range * l.range) continue
      const dist = Math.sqrt(d2)
      const nDot = flat ? 0.64 : (dx * nx + dy * ny + dz * nz) / (dist + 0.001)
      if (nDot < -0.01 || blocked(tile?.opaque ?? walls, x, z, l.x, l.z)) continue
      if (tile && blockedByLintel(tile.lintels, x, y, z, dx, dy, dz)) continue
      // Above the door head the copy room is solid even across its floor opening.
      if (!campaign && ny === 1 && y < 0.01 && z >= 12.94 && l.color.r === 1 && id === 'office') continue
      if (!campaign && id === 'office' && (z - 13) * (l.z - 13) < 0 && y + ((l.y - y) * (13 - z)) / (l.z - z) > 2.34)
        continue
      const fade = 1 - dist / l.range
      // The reflector directs light down. Only a small indirect component
      // reaches the ceiling and the top of adjacent wall panels.
      const distribution = l.recessed ? 0.055 + 0.945 * clamp((1.38 * dy) / (dist + 0.001)) : 1
      let intensity = (l.power * distribution * (0.14 + 0.86 * Math.max(nDot, 0)) * fade * fade) / (d2 + 1.6)
      if (l.stripHalf) {
        // A metal backplate cuts direct emission above the fixture. The
        // small ceiling bounce follows the full lens, avoiding a saturated
        // point hotspot behind the diffuser in the HDR bloom pass.
        // At long range the scattered component softens the cutoff.
        const cone = clamp((1.28 * dy) / (Math.min(dist, 6) + 0.001))
        intensity *= cone * cone * (3 - 2 * cone)
        if (ny < -0.9 && dy < 0) {
          const end = Math.max(0, Math.abs(dx) - l.stripHalf)
          intensity += 0.006 * l.power * fade * fade / (1 + 2 * (end * end + dy * dy + dz * dz))
        }
      }
      const target = l.switchable ? this.extra : out
      target.r += l.color.r * intensity
      target.g += l.color.g * intensity
      target.b += l.color.b * intensity
    }
    if (!campaign && id === 'airport' && x > 15 && x <= 30 && z > 10) {
      // Project each point back to the eastern curtain wall along one fixed solar vector.
      const rise = (30 - x) * 0.345,
        u = z - (30 - x) * 0.65
      const sill = y + rise
      const incidence = flat ? 0.85 : clamp(nx + ny * 0.345 - nz * 0.65)
      out.r += 0.08
      out.g += 0.13
      out.b += 0.22
      if (y > 0.01 && incidence > 0 && sill > 0.34 && sill < 6.99 && u > 10.1 && u < 37.95) {
        const penumbra = 0.055 + 0.009 * (30 - x)
        const mullion = clamp((Math.abs(((u - 10 + 1.4) % 2.8) - 1.4) - 0.07) / penumbra)
        const cross = clamp((Math.abs(sill - 3.68) - 0.055) / penumbra)
        let sun = mullion * cross * incidence * 6.8
        if (x < 25.7 && Math.abs(((z - 0.65 * (25.7 - x) + 4.5) % 7) - 3.5) < 0.68) sun *= 0.055
        out.r += sun
        out.g += sun * 0.54
        out.b += sun * 0.24
      }
    }
    if (tile && id !== 'tunnels') {
      const airport = id === 'airport',
        edge = airport ? this.level.width : 0
      const distance = Math.abs(x - edge)
      if (distance < windowReach) {
        const k = (1 - distance / windowReach) ** 2
        // Test the sky and sun independently. Inside a wide doorway a side
        // panel can mask the nearest pane while leaving the angled ray clear.
        const pane = edge + (airport ? -0.14 : 0.14)
        const sky = blocked(tile.opaque, x, z, pane, z) ? 0 : k
        if (airport) {
          this.glazing = sky
          const u = z - distance * 0.65,
            h = y + distance * 0.345
          const rib = clamp((Math.abs(u / 2.5 - Math.round(u / 2.5)) * 2.5 - 0.065) / (0.1 + distance * 0.025))
          const run = pane - x
          const incidence = rib * clamp(nx + ny * 0.345 - nz * 0.65)
          const sun =
            incidence > 0 &&
            h > 0.34 &&
            h < ceiling - 0.34 &&
            !blocked(tile.opaque, x, z, pane, z - run * 0.65) &&
            !blockedByLintel(tile.lintels, x, y, z, run, run * 0.345, -run * 0.65)
              ? k * incidence * 5.5
              : 0
          out.r += 0.22 * sky + sun
          out.g += 0.24 * sky + 0.55 * sun
          out.b += 0.29 * sky + 0.23 * sun
        } else {
          out.r += 0.09 * sky
          out.g += 0.22 * sky
          out.b += 0.42 * sky
        }
      }
    }
    // Local contact occlusion for the floor, lower walls, and ceiling joins.
    let ao = 1
    if (ny === 0 && !flat) ao = 0.66 + 0.34 * clamp(Math.min(y, ceiling - y) * 2)
    if (Math.abs(ny) > 0.9 && (y < 0.01 || y >= ceiling - 0.01)) {
      let near = 0.66
      for (const b of walls) near = Math.min(near, Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2))
      ao *= 0.43 + 0.57 * Math.sqrt(clamp(near / 0.66))
      if (y < 0.01)
        for (const b of obstacles) {
          const dx = Math.max(0, Math.abs(x - b.x) - b.w * 0.43),
            dz = Math.max(0, Math.abs(z - b.z) - b.d * 0.43)
          const d2 = dx * dx + dz * dz
          if (d2 < 0.32) ao *= 1 - (b.kind === 'chair' ? 0.55 : 0.72) * Math.pow(1 - Math.sqrt(d2 / 0.32), 2)
        }
    }
    this.extra.multiplyScalar(ao)
    return out.multiplyScalar(ao)
  }
}
