// Test-only navigator. It sees the same walls, furniture and eye pose as the
// player. Its only output at runtime is a normalised input command.
import { clearAt, RADIUS, type Command } from './sim'
import type { Level, Pose, Rect } from './types'

type Point = Pick<Pose, 'x' | 'z'>
const CELL = 0.2

function visible(a: Point, b: Point, solids: Rect[], margin: number) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05)
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    if (!clearAt(solids, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, margin)) return false
  }
  return true
}

function search(level: Level, margin: number): Point[] | null {
  const { start, exit } = level
  const solids = [...level.walls, ...level.obstacles]
  const width = Math.ceil(level.width / CELL),
    depth = Math.ceil(level.depth / CELL)
  const index = (x: number, z: number) => Math.round(x / CELL) + width * Math.round(z / CELL)
  const point = (i: number) => ({ x: (i % width) * CELL, z: Math.floor(i / width) * CELL })
  const first = index(start.x, start.z)
  const last = index(exit.x, exit.z + 0.72)
  const parents = new Int32Array(width * depth).fill(-1)
  const queue = [first]
  parents[first] = first
  for (const i of queue) {
    if (i === last) break
    for (const next of [i - width, i - 1, i + 1, i + width]) {
      if (parents[next] !== -1) continue
      const { x, z } = point(next)
      if (!clearAt(solids, x, z, margin)) {
        parents[next] = -2
        continue
      }
      parents[next] = i
      queue.push(next)
    }
  }
  if (parents[last] < 0) return null
  const reversed: Point[] = []
  for (let i = last; i !== first; i = parents[i]) reversed.push(point(i))

  // Remove grid zigzags without taking shortcuts through corners.
  const path: Point[] = [{ x: start.x, z: start.z }]
  let length = reversed.length
  while (length > 0) {
    let i = 0
    while (i < length && !visible(path[path.length - 1], reversed[i], solids, margin - 0.01)) i++
    if (i === length) return null
    path.push(reversed[i])
    length = i
  }
  path.push({ x: exit.x, z: exit.z - 0.38 })
  return path
}

export function route(level: Level): Point[] {
  for (const clearance of [0.23, 0.12, 0.03]) {
    const path = search(level, RADIUS + clearance)
    if (path) return path
  }
  throw new Error(`Kein begehbarer Weg in ${level.name}.`)
}

export function driver(level: Level) {
  const points = route(level)
  let i = 1
  return (pose: Pose): Command => {
    while (i + 1 < points.length && Math.hypot(points[i].x - pose.x, points[i].z - pose.z) < 0.18) i++
    const dx = points[i].x - pose.x,
      dz = points[i].z - pose.z
    const angle = Math.atan2(dx, -dz) + pose.yaw
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const turn = Math.max(-1, Math.min(1, Math.atan2(sin, cos) * 2.2))
    const speed = Math.min(1, Math.hypot(dx, dz) / 0.83) * Math.max(0, Math.min(1, cos + 0.14))
    return { forward: speed * cos, right: speed * sin, turn, lookX: 0, lookY: 0 }
  }
}
