import { CylinderGeometry, Matrix4, TorusGeometry, Vector3 } from 'three'
import { hangTraverses } from './traverse'
import type { Kit } from './kit'
import type { Rect } from './types'

const steel = 0x6a7981,
  clamp = 0x3c4749,
  iron = 0x293438
const offset = 0.132 // distance from exposed wall to pipe axis
const up = new Vector3(0, 1, 0)

// Trace the union of the expanded wall strips. The grid only needs cells at
// wall boundaries. Internal edges (including T junctions) disappear entirely.
function outlines(walls: Rect[], width: number, depth: number) {
  const edges = (center: number, size: number) => {
    // The level's end caps are 1 cm shorter than the side faces. Align them
    // at junctions before tracing, so this never creates a 1 cm elbow.
    const half = size / 2 + (size > 0.2 ? 0.01 : 0) + offset
    return [center - half, center + half].map((v) => Math.round(v * 1000) / 1000)
  }
  const rectangles = walls.map(({ x, z, w, d }) => [...edges(x, w), ...edges(z, d)])
  const grid = (i: number) => [...new Set(rectangles.flatMap((a) => [a[i], a[i + 1]]))].sort((a, b) => a - b)
  const xs = grid(0),
    zs = grid(2)
  const solid = xs
    .slice(1)
    .map((right, i) =>
      zs
        .slice(1)
        .map((far, j) =>
          rectangles.some(([x0, x1, z0, z1]) => xs[i] >= x0 && right <= x1 && zs[j] >= z0 && far <= z1)
        )
    )
  const stride = zs.length
  const next = new Map<number, number>()
  for (let i = 0; i < solid.length; i++)
    for (let j = 0; j < solid[i].length; j++) {
      if (!solid[i][j]) continue
      const a = i * stride + j,
        b = a + stride
      if (!solid[i][j - 1]) next.set(a, b)
      if (!solid[i + 1]?.[j]) next.set(b, b + 1)
      if (!solid[i][j + 1]) next.set(b + 1, a + 1)
      if (!solid[i - 1]?.[j]) next.set(a + 1, a)
    }
  const loops: Vector3[][] = []
  while (next.size) {
    const start = next.keys().next().value!
    let index = start
    const points: Vector3[] = []
    do {
      points.push(new Vector3(xs[Math.floor(index / stride)], 0, zs[index % stride]))
      const dest = next.get(index)!
      next.delete(index)
      index = dest
    } while (index !== start)
    // Discard the loop on the exterior of the building and merge straight runs.
    if (points.some((p) => p.x < 0 || p.z < 0 || p.x > width || p.z > depth)) continue
    loops.push(
      points.filter((_, i) => {
        const a = points[(i + points.length - 1) % points.length],
          b = points[(i + 1) % points.length]
        return a.x !== b.x && a.z !== b.z
      })
    )
  }
  return loops
}

// Both tangent rings of each bend coincide with the adjoining straights.
// A multiple of four keeps the vertices aligned under any quarter turn.
function run(
  k: Kit,
  points: Vector3[],
  radius: number,
  color: number,
  bend: number,
  closed: boolean,
  mount?: (start: Vector3, dir: Vector3, length: number) => number | undefined
) {
  const count = points.length,
    sides = radius < 0.06 ? 8 : 12
  const joints = points.map((corner, i) => {
    const incoming = corner.clone().sub(points[(i + count - 1) % count])
    const outgoing = points[(i + 1) % count].clone().sub(corner)
    if (!closed && (i === 0 || i === count - 1)) return { a: corner, b: corner }
    const r = Math.min(
      bend,
      incoming.length() / (closed || i !== 1 ? 2 : 1),
      outgoing.length() / (closed || i !== count - 2 ? 2 : 1)
    )
    incoming.normalize()
    outgoing.normalize()
    const a = corner.clone().addScaledVector(incoming, -r)
    const b = corner.clone().addScaledVector(outgoing, r)
    const center = a.clone().addScaledVector(outgoing, r)
    const u = outgoing.negate()
    const frame = new Matrix4().makeBasis(u, incoming, new Vector3().crossVectors(u, incoming)).setPosition(center)
    k.tube(new TorusGeometry(r, radius, sides, 6, Math.PI / 2).applyMatrix4(frame), color)
    return { a, b }
  })
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const start = joints[i].b,
      end = joints[(i + 1) % count].a
    const dir = end.clone().sub(start)
    const length = dir.length()
    if (length < 0.0001) continue
    dir.normalize()
    const section = (from: number, to: number) => {
      const p = start.clone().addScaledVector(dir, (from + to) / 2)
      const geo = new CylinderGeometry(radius, radius, to - from, sides, Math.ceil((to - from) / 0.68), true)
      if (dir.x) geo.rotateZ(Math.PI / 2)
      if (dir.z) geo.rotateX(Math.PI / 2)
      k.tube(geo.translate(p.x, p.y, p.z), color)
    }
    const valve = mount?.(start, dir, length)
    if (valve === undefined) section(0, length)
    else {
      section(0, valve - 0.2)
      section(valve + 0.2, length)
    }
  }
}

const lines = [
  { y: 2.635, r: 0.087, color: 0xa36c50, header: 3.21, approach: 2.6, bridge: 3.31 },
  { y: 2.445, r: 0.052, color: steel, header: 3.0, approach: 2.26, bridge: 3.12 },
  { y: 1.245, r: 0.069, color: 0x9b5942, header: 2.79, approach: 1.94, bridge: 0 },
]

function wallCircuit(
  k: Kit,
  loop: Vector3[],
  line: (typeof lines)[number],
  pending: Map<string, () => void>
) {
  const { y, r, color, header, approach, bridge } = line
  const { exit, width } = k.level
  const points: Vector3[] = []
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i],
      b = loop[(i + 1) % loop.length]
    const point = (z: number, h: number) => new Vector3(a.x, h, z)
    // Keep the entire exit clear. Each line climbs the jamb and returns
    // along the other wall at its original height, without crossing its peers.
    if (a.z < exit.z && Math.abs(a.x - exit.x) < 1.6) {
      const turn = [point(approach, y), point(approach, header), point(exit.z + 0.3, header)]
      points.push(...(a.z === b.z ? turn : turn.reverse()))
    } else points.push(point(a.z, y))
    // Divert the two upper lines over the barred cold-air intake.
    if (bridge && a.x === b.x && a.x > width - 0.3 && (a.z - 24.59) * (b.z - 24.59) < 0) {
      const span = y > 2.5 ? 1.67 : 1.46,
        l = 24.59 - span,
        h = 24.59 + span
      const over = [point(l, y), point(l, bridge), point(h, bridge), point(h, y)]
      points.push(...(a.z < b.z ? over : over.reverse()))
    }
  }
  run(k, points, r, color, 0.194, true, (start, dir, length) => {
    if ((start.y !== y && start.y !== bridge) || dir.y || length < 0.8) return
    const axis = dir.x ? 'x' : 'z'
    const outward = new Vector3(dir.z, 0, -dir.x)
    const collar = (t: number, size: number, span: number, paint: number) => {
      const p = start.clone().addScaledVector(dir, t)
      k.pipe(p.x, p.y, p.z, size, span, axis, paint)
    }
    const foot = (t: number, w: number, h: number, d: number) => {
      const p = start
        .clone()
        .addScaledVector(dir, t)
        .addScaledVector(outward, d / 2 - offset - 0.003)
      k.box(p.x, p.y, p.z, dir.x ? w : d, h, dir.x ? d : w, iron)
    }
    // A half-size valve with its own 40 cm spool replaces part of the pipe.
    // Backplate, wheel and every clamp stay inside the 30 cm collision margin.
    let valve: number | undefined
    if (!bridge && length > 3.5) {
      const t = length / 2
      const p = start.clone().addScaledVector(dir, t)
      // Put handwheels in the service lights' pools, on the lit face of the wall.
      const lit = k.lights.lamps.some((l) => {
        const dx = l.x - p.x,
          dz = l.z - p.z
        return dx * outward.x + dz * outward.z > 0 && dx * dx + dz * dz < 3.25
      })
      if (
        lit &&
        !k.level.obstacles.some((o) => Math.abs(p.x - o.x) < o.w / 2 + 0.46 && Math.abs(p.z - o.z) < o.d / 2 + 0.46)
      ) {
        valve = t
        const base = p.addScaledVector(outward, -offset / 2)
        foot(t, 0.149, 0.14, 0.077)
        k.model('valve', base.x, y, base.z, Math.atan2(outward.x, outward.z), '', 0.5)
        for (const s of [-1, 1]) {
          collar(t + s * 0.2, 0.083, 0.06, iron)
          collar(t + s * 0.24, 0.096, 0.022, steel)
        }
      }
    }
    const count = Math.ceil(length / 2.6)
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? length / 2 : 0.47 + ((length - 0.94) * i) / (count - 1)
      if (valve !== undefined && Math.abs(t - valve) < 0.38) continue
      if (!bridge) {
        // The lower pipe passes through a rubber seat 132 mm off the wall.
        const wall = start.clone().addScaledVector(dir, t).addScaledVector(outward, -offset)
        k.model('pipeclamp', wall.x, y, wall.z, Math.atan2(outward.x, outward.z))
        continue
      }
      const simple = () => {
        foot(t, 0.088, r * 1.72, offset)
        collar(t, r + 0.016, 0.078, clamp)
      }
      // On lit straights the two upper bands can share one backing plate.
      // The loops diverge at the intake and the exit. Defer the upper ring
      // until an exact match on the smaller line confirms both seats fit.
      const p = start.clone().addScaledVector(dir, t)
      const lit = start.y === y && k.lights.lamps.some((l) => {
        const dx = l.x - p.x, dz = l.z - p.z
        return dx * outward.x + dz * outward.z > 0 && dx * dx + dz * dz < 0.55 ** 2
      })
      if (!lit) {
        simple()
        continue
      }
      const key = [p.x, p.z, outward.x, outward.z].join('/')
      if (line === lines[0]) pending.set(key, simple)
      else if (pending.delete(key)) {
        const wall = p.addScaledVector(outward, -offset)
        k.model('upperclamp', wall.x, (lines[0].y + y) / 2, wall.z, Math.atan2(outward.x, outward.z))
      } else simple()
    }
    return valve
  })
}

function overhead(k: Kit) {
  const h = k.level.ceiling
  const { centers, height } = hangTraverses(k)
  const ends = [13.55, 31.45]
  for (const x of centers) {
    const at = (z: number, y: number) => new Vector3(x, y, z)
    // The supply lines turn up into ceiling penetrations at both ends.
    run(k, [at(ends[0], h), at(ends[0], height), at(ends[1], height), at(ends[1], h)], 0.125, steel, 0.218, false)
  }
  // Halfway between the two adjacent hangers on the outer supply line.
  k.model('bellows', centers[3], height, 23.545)
  // Each pair shares one plate. Its 64 mm lip ends 8 mm before the elbow.
  for (let i = 0; i < centers.length; i += 2) {
    const x = (centers[i] + centers[i + 1]) / 2
    for (const z of ends) k.model('pipesleeve', x, h, z, 0, '', 1, Math.PI / 2)
  }
}

export function pipes(k: Kit) {
  const { width, depth } = k.level
  const walls = k.level.walls.filter((w) => Math.max(w.w, w.d) > 0.48 && w.d !== k.level.exit.z + 0.15)
  for (const { x, z, w, d } of walls) {
    for (const y of [0.27, 2.81]) k.box(x, y, z, w + 0.052, 0.065, d + 0.052, iron)
  }
  for (const loop of outlines(walls, width, depth)) {
    const pending = new Map<string, () => void>()
    for (const line of lines) wallCircuit(k, loop, line, pending)
    for (const simple of pending.values()) simple()
  }
  overhead(k)
}
