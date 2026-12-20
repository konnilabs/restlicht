import { BufferAttribute, PlaneGeometry } from 'three'
import type { Rect } from './types'

// Include the drain rims in the lighting grid. Each quad is then entirely
// concrete or entirely inside an opening, even at a coarse sample spacing.
function axis(size: number, resolution: number, edges: number[]) {
  const count = Math.ceil(size / resolution)
  const values = Array.from({ length: count + 1 }, (_, i) => size * i / count)
  return [...values, ...edges].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1e-6)
}

export function recessedFloor(width: number, depth: number, resolution: number, openings: readonly Rect[]) {
  const xs = axis(width, resolution, openings.flatMap(({ x, w }) => [x - w / 2, x + w / 2]))
  const zs = axis(depth, resolution, openings.flatMap(({ z, d }) => [z - d / 2, z + d / 2]))
  const geo = new PlaneGeometry(width, depth, xs.length - 1, zs.length - 1)
  const { position, uv } = geo.attributes
  const indices = geo.index!.array
  let next = 0
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const index = j * xs.length + i
      // The kit rotates the plane by -90 degrees around X. Preserve the
      // original texture coordinates on either side of every extra grid line.
      position.setXY(index, xs[i] - width / 2, depth / 2 - zs[j])
      uv.setXY(index, xs[i] / width, 1 - zs[j] / depth)
      if (!i || !j) continue
      const mx = (xs[i] + xs[i - 1]) / 2, mz = (zs[j] + zs[j - 1]) / 2
      if (openings.some(({ x, z, w, d }) => Math.abs(mx - x) < w / 2 && Math.abs(mz - z) < d / 2)) continue
      const first = 6 * ((j - 1) * (xs.length - 1) + i - 1)
      if (first !== next) indices.copyWithin(next, first, first + 6)
      next += 6
    }
  }
  // Trim the index itself, since static batches are merged before rendering.
  geo.setIndex(new BufferAttribute(indices.slice(0, next), 1))
  return geo
}
