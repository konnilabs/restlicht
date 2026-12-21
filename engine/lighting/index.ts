export * from './profiles'

/** Solid XZ rectangle in world units extending from bottom to the ceiling. */
export type LightBarrier = { x: number; z: number; w: number; d: number; bottom: number }

/** Regular cell-centred irradiance grid, with its lower corner at world (0,0,0). */
export type ProbeLayout = {
  width: number
  height: number
  depth: number
  nx: number
  ny: number
  nz: number
  barriers: readonly LightBarrier[]
}

/** Mutable linear RGB result. Compatible with a renderer's colour object. */
export type Irradiance = { r: number; g: number; b: number }

/** Test a segment against walls and overhead barriers. Both endpoints are in world coordinates. */
export function lightVisible(
  barriers: readonly LightBarrier[],
  x: number, y: number, z: number,
  tx: number, ty: number, tz: number
) {
  const dx = 1 / (tx - x || 1e-10), dz = 1 / (tz - z || 1e-10)
  for (const b of barriers) {
    // Inset the solid by up to 2 mm. A face can see its own half-space.
    const sx = (b.x - x) * dx
    const rx = (b.w * 0.5 - Math.min(0.002, b.w * 0.1)) * Math.abs(dx)
    if (sx + rx <= 0 || sx - rx >= 1) continue
    const sz = (b.z - z) * dz
    const rz = (b.d * 0.5 - Math.min(0.002, b.d * 0.1)) * Math.abs(dz)
    const near = Math.max(0, sx - rx, sz - rz), far = Math.min(1, sx + rx, sz + rz)
    if (near >= far) continue
    // A ray must clear the underside over the *entire* thickness of a lintel.
    if (b.bottom <= 0 || y + (ty - y) * (ty > y ? far : near) > b.bottom + 0.002) return false
  }
  return true
}

const header = 12
const maxIrradiance = 2
const magic = 0x524c5001  // RLP, format 1
function size(g: ProbeLayout) {
  for (const n of [g.nx, g.ny, g.nz]) {
    if (!Number.isSafeInteger(n) || n < 1) throw Error('Invalid probe count')
  }
  for (const length of [g.width, g.height, g.depth]) {
    if (!Number.isFinite(length) || length <= 0) throw Error('Invalid probe extent')
  }
  for (const { x, z, w, d, bottom } of g.barriers) {
    if (![x, z, w, d, bottom].every(Number.isFinite) || w <= 0 || d <= 0 || bottom < 0)
      throw Error('Invalid light barrier')
  }
  return g.nx * g.ny * g.nz * 3
}

// Cache mismatch and accidental truncation/corruption checks. The host owns transport integrity.
function checksum(bytes: Uint8Array) {
  let value = 2166136261
  for (const byte of bytes) value = Math.imul(value ^ byte, 16777619)
  return value >>> 0
}

function signature(grid: ProbeLayout, revision: string) {
  const { width, height, depth, nx, ny, nz, barriers } = grid
  const inputs = [width, height, depth, nx, ny, nz, barriers.map(b => [b.x, b.z, b.w, b.d, b.bottom]), revision]
  return checksum(new TextEncoder().encode(JSON.stringify(inputs)))
}

/** Encode a complete grid of linear RGB triplets, X fastest, then Z, then Y. Values above 2 saturate. */
export function encodeProbes(grid: ProbeLayout, revision: string, values: Float32Array): Uint8Array {
  if (values.length !== size(grid)) throw Error('Incomplete probe data')
  const bytes = new Uint8Array(header + values.length)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, magic)
  view.setUint32(4, signature(grid, revision))
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i]) || values[i] < 0) throw Error('Invalid irradiance')
    bytes[header + i] = Math.round(255 * Math.sqrt(Math.min(1, values[i] / maxIrradiance)))
  }
  view.setUint32(8, checksum(bytes.subarray(header)))
  return bytes
}

// Index the barriers intersecting each interpolation cell. Interior queries need no ray tests.
function indexBarriers({ nx, nz, width, depth, barriers }: ProbeLayout) {
  const cells: LightBarrier[][] = []
  const dx = nx / width, dz = nz / depth
  for (const b of barriers) {
    const x0 = Math.max(0, Math.floor((b.x - b.w / 2) * dx + 0.5))
    const z0 = Math.max(0, Math.floor((b.z - b.d / 2) * dz + 0.5))
    const x1 = Math.min(nx, Math.floor((b.x + b.w / 2) * dx + 0.5))
    const z1 = Math.min(nz, Math.floor((b.z + b.d / 2) * dz + 0.5))
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) (cells[j * (nx + 1) + i] ??= []).push(b)
  }
  return cells
}

/** Read-only, renderer-independent field of indirect illumination. Hold the layout immutable during use. */
export class ProbeField {
  private readonly cells: LightBarrier[][]
  private readonly values: Float32Array

  /** Rejects incompatible bake inputs, invalid dimensions, format or checksum before use. */
  constructor(private readonly grid: ProbeLayout, revision: string, bytes: Uint8Array) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    if (bytes.length !== header + size(grid) || view.getUint32(0) !== magic) throw Error('Invalid probe file')
    if (view.getUint32(4) !== signature(grid, revision)) throw Error('Stale probe file')
    const data = bytes.subarray(header)
    if (view.getUint32(8) !== checksum(data)) throw Error('Damaged probe data')
    this.values = Float32Array.from(data, n => (n / 255) ** 2 * maxIrradiance)
    this.cells = indexBarriers(grid)
  }

  /** Interpolate up to eight visible probes. Overwrites out, returning false and black outside coverage. */
  sample(x: number, y: number, z: number, out: Irradiance): boolean {
    const { nx, ny, nz, width, height, depth } = this.grid
    out.r = out.g = out.b = 0
    if (!(x >= 0 && y >= 0 && z >= 0 && x <= width && y <= height && z <= depth)) return false
    const dx = width / nx, dy = height / ny, dz = depth / nz
    const u = x / dx + 0.5, v = y / dy + 0.5, w = z / dz + 0.5
    const i = Math.floor(u), j = Math.floor(v), k = Math.floor(w)
    const near = this.cells[k * (nx + 1) + i]
    let weight = 0
    for (let iz = Math.max(0, k - 1); iz <= Math.min(k, nz - 1); iz++) {
      const wz = 1 - Math.abs(w - iz - 1)
      for (let ix = Math.max(0, i - 1); ix <= Math.min(i, nx - 1); ix++) {
        const wxz = wz * (1 - Math.abs(u - ix - 1))
        for (let iy = Math.max(0, j - 1); iy <= Math.min(j, ny - 1); iy++) {
          const s = wxz * (1 - Math.abs(v - iy - 1))
          if (s <= 0) continue
          if (near && !lightVisible(near, x, y, z, (ix + 0.5) * dx, (iy + 0.5) * dy, (iz + 0.5) * dz)) continue
          const p = ((iy * nz + iz) * nx + ix) * 3
          weight += s
          out.r += this.values[p] * s
          out.g += this.values[p + 1] * s
          out.b += this.values[p + 2] * s
        }
      }
    }
    if (weight === 0) return false
    out.r /= weight
    out.g /= weight
    out.b /= weight
    return true
  }
}
