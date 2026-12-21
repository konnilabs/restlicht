import { encodeProbes, lightVisible, type Irradiance } from '@engine/lighting'
import { tubeHalfLength } from '../../src/classicLamps'
import { bakeInputs } from '../../src/lightingBake'
import type { Level } from '../../src/types'

type Position = { x: number; y: number; z: number }
type Patch = Position & Irradiance & { nx: number; ny: number; nz: number; area: number }
type Scene = ReturnType<typeof bakeInputs>

// Bin each emitter once by its reach. A probe in the largest terminal never needs
// to walk all the surfaces or lights of the entire map.
class Tiles<T> {
  private bins = new Map<number, T[]>()
  add(x: number, z: number, rx: number, rz: number, item: T) {
    for (let j = Math.floor((z - rz) / 4); j <= Math.floor((z + rz) / 4); j++) {
      for (let i = Math.floor((x - rx) / 4); i <= Math.floor((x + rx) / 4); i++) {
        const key = i + j * 8192
        let bucket = this.bins.get(key)
        if (!bucket) this.bins.set(key, bucket = [])
        bucket.push(item)
      }
    }
  }
  at(x: number, z: number): readonly T[] {
    return this.bins.get(Math.floor(x / 4) + Math.floor(z / 4) * 8192) ?? []
  }
}

function linear(byte: number) {
  const x = byte / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

// Distribute power over the emitting length, so both sides of a long fixture
// contribute independently when one end disappears behind a doorway.
function emitters(scene: Scene) {
  const lights = new Tiles<Position & Irradiance & { range: number; downward: boolean }>()
  for (const l of scene.lights) {
    const half = l.stripHalf || (l.recessed ? tubeHalfLength : 0)
    const offset = half / Math.sqrt(3)
    const power = l.power / (half ? 2 : 1)
    for (const dx of half ? [-offset, offset] : [0]) {
      const x = l.x + dx
      lights.add(x, l.z, l.range, l.range, {
        x, y: l.y, z: l.z, range: l.range,
        downward: half > 0,
        r: linear(l.color >> 16 & 255) * power,
        g: linear(l.color >> 8 & 255) * power,
        b: linear(l.color & 255) * power,
      })
    }
  }
  return lights
}

/** Deterministic one-bounce diffuse transfer. The browser only reads the final samples. */
export function bakeIrradiance(level: Level, scene = bakeInputs(level)): Float32Array {
  const { grid, albedo } = scene
  const { width, height, depth, nx, ny, nz } = grid
  const sx = width / nx, sy = height / ny, sz = depth / nz
  const air = level.id === 'airport'
  const reach = air ? 9 : 5.5
  const skyReach = 9
  const radius = Math.max(reach, skyReach, ...scene.lights.map(l => l.range))
  const walls = new Tiles<typeof grid.barriers[number]>()
  for (const b of grid.barriers) walls.add(b.x, b.z, radius + b.w / 2, radius + b.d / 2, b)
  const lights = emitters(scene)
  const patches = new Tiles<Patch>()

  // Stage 1. Compute incident light at finite floor, ceiling and wall patches.
  // Albedo is linear diffuse reflectivity, independent of the display transform.
  function reflect(
    x: number, y: number, z: number, nx: number, ny: number, nz: number, area: number, rho: number
  ) {
    if (x <= 0 || z <= 0 || x >= width || z >= depth) return
    const opaque = walls.at(x, z)
    let r = 0, g = 0, b = 0
    for (const l of lights.at(x, z)) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z
      const d2 = dx * dx + dy * dy + dz * dz
      const facing = dx * nx + dy * ny + dz * nz
      if (facing <= 0 || d2 >= l.range * l.range || (l.downward && dy <= 0)) continue
      if (!lightVisible(opaque, x, y, z, l.x, l.y, l.z)) continue
      const d = Math.sqrt(d2)
      const cone = l.downward ? Math.min(1, 1.38 * dy / d) : 1
      const incidence = cone * (facing / d) * (1 - d / l.range) ** 2 / (d2 + 1.6)
      r += incidence * l.r
      g += incidence * l.g
      b += incidence * l.b
    }
    const edge = air ? width : 0
    const distance = Math.abs(x - edge)
    if (level.id !== 'tunnels' && distance < skyReach && (!air || level.campaign || z > 10)) {
      const pane = edge + (air ? -0.17 : 0.17)
      if (lightVisible(opaque, x, y, z, pane, height * 0.55, z)) {
        const sky = (1 - distance / skyReach) ** 2 * (0.55 + (air ? nx : -nx) * 0.45)
        r += (air ? 0.22 : 0.09) * sky
        g += (air ? 0.24 : 0.22) * sky
        b += (air ? 0.29 : 0.42) * sky
      }
      if (air) {
        const u = z - distance * 0.65, sill = y + distance * 0.345
        if (sill > 0.34 && sill < height - 0.34 && u > (level.campaign ? 0 : 10) &&
            lightVisible(opaque, x, y, z, pane, sill, u)) {
          const sun = Math.max(0, nx + ny * 0.345 - nz * 0.65) * 5.5 * (1 - distance / skyReach) ** 2
          r += sun
          g += sun * 0.55
          b += sun * 0.23
        }
      }
    }
    if (r + g + b <= 0) return
    patches.add(x, z, reach, reach, { x, y, z, nx, ny, nz, area, r: r * rho, g: g * rho, b: b * rho })
  }

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = (ix + 0.5) * sx, z = (iz + 0.5) * sz
      let roof = height
      for (const b of walls.at(x, z)) {
        if (Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) roof = Math.min(roof, b.bottom)
      }
      if (roof <= 0) continue
      reflect(x, 0, z, 0, 1, 0, sx * sz, albedo.floor)
      reflect(x, roof, z, 0, -1, 0, sx * sz, albedo.roof)
    }
  }
  for (const wall of grid.barriers) {
    const vertical = wall.w < wall.d
    const span = vertical ? wall.d : wall.w
    const h = height - wall.bottom
    // A wall sconce can sit less than half a metre from the wall. Resolve
    // that steep near field more finely than the much smoother ceiling lights.
    const spacing = level.id === 'tunnels' ? 0.6 : 1
    const across = Math.ceil(span / spacing), up = Math.ceil(h / spacing)
    for (let i = 0; i < across; i++) {
      const u = ((i + 0.5) / across - 0.5) * span
      for (let j = 0; j < up; j++) {
        const y = wall.bottom + (j + 0.5) * h / up
        for (const side of [-1, 1]) {
          const x = wall.x + (vertical ? side * wall.w / 2 : u)
          const z = wall.z + (vertical ? u : side * wall.d / 2)
          if (level.id === 'office' && wall.x === 0 && vertical) continue
          if (air && wall.x === width && vertical && (level.campaign || z > 10)) continue
          reflect(x, y, z, vertical ? side : 0, 0, vertical ? 0 : side, span * h / (across * up), albedo.wall)
        }
      }
    }
  }

  // Stage 2. Gather visible, diffuse virtual emitters at the grid centres.
  // The projected area approximates the solid angle of a disc, bounded near the wall.
  const values = new Float32Array(nx * ny * nz * 3)
  let index = 0
  for (let iy = 0; iy < ny; iy++) {
    const y = (iy + 0.5) * sy
    for (let iz = 0; iz < nz; iz++) {
      const z = (iz + 0.5) * sz
      for (let ix = 0; ix < nx; ix++) {
        const x = (ix + 0.5) * sx
        const opaque = walls.at(x, z)
        let r = 0, g = 0, b = 0
        for (const p of patches.at(x, z)) {
          const dx = x - p.x, dy = y - p.y, dz = z - p.z
          const d2 = dx * dx + dy * dy + dz * dz
          const facing = p.nx * dx + p.ny * dy + p.nz * dz
          if (facing <= 0 || d2 >= reach * reach) continue
          if (!lightVisible(opaque, x, y, z, p.x, p.y, p.z)) continue
          const projected = p.area * facing / (Math.sqrt(d2) * (Math.PI * d2 + p.area))
          const weight = projected * (1 - d2 / (reach * reach)) ** 2
          r += weight * p.r
          g += weight * p.g
          b += weight * p.b
        }
        // Mean cosine over a sphere for isotropic receiver orientation.
        values[index++] = 0.25 * r
        values[index++] = 0.25 * g
        values[index++] = 0.25 * b
      }
    }
  }
  return values
}

export function bakeLevel(level: Level) {
  const scene = bakeInputs(level)
  return encodeProbes(scene.grid, scene.revision, bakeIrradiance(level, scene))
}
