import type { Level } from './types'
import dimensions from './lighting.json'

if (dimensions.version !== 1 || Object.values(dimensions).some(n => !Number.isFinite(n) || n <= 0))
  throw Error('Invalid lighting profile')
export const stripHalfLength = dimensions.stripLengthMeters / 2
export const tubeHalfLength = dimensions.tubeLengthMeters / 2
export const tubeOffset = dimensions.tubeSpacingMeters / 2

// Numeric fixture descriptions are shared by the renderer and the offline light baker.
// No Three.js or scene initialization is needed to read the three classic light rigs.
export interface Fixture {
  x: number
  y: number
  z: number
  color: number
  power: number
  range: number
  recessed?: boolean
  switchable?: boolean
  stripHalf?: number
}

function source(x: number, y: number, z: number, color: number, power: number, range: number): Fixture {
  return { x, y, z, color, power, range }
}

export function exitLight(level: Level) {
  return source(level.exit.x, 1.3, level.exit.z + 0.27, 0x68fff4, 10, 5)
}

export function officeLights(level: Level) {
  const panels = [
    [2, 3],
    [6, 5.9],
    [10.8, 3],
    [13, 6.8],
    [17, 3.8],
    [18, 10.6],
    [3.6, 10.42],
    [5.36, 15.31],
    [9, 17.2],
    [12.68, 19.65],
    [5, 22.17],
    [9, 23.22],
    [16.65, 15.55],
    [16.24, 22],
  ]
  const panel = (x: number, z: number, color: number, power: number, range: number, switchable = false): Fixture =>
    ({ ...source(x, level.ceiling - 0.076, z, color, power, range), recessed: true, switchable })
  const lamps = panels.map(([x, z]) => panel(x, z, 0xadddff, x === 9 ? 24 : 18, 6.45))
  lamps.push(panel(9, 11.64, 0xffac55, 78, 7.4), panel(9, 14.67, 0xbce7ff, 30, 6.1, true))
  for (let z = 1; z < 25; z += 5) lamps.push(source(0.52, 1.68, z, 0x73c2ff, 12, 5))
  return { panels, lamps }
}

export const hallLensY = dimensions.hallLensHeightMeters
export const shortRatio = dimensions.shortStripLengthMeters / dimensions.stripLengthMeters

export function airportLights() {
  const transfer = []
  const transferScale = 2.68 / 2.98
  for (const z of [3, 9, 16, 20, 26, 32, 36])
    for (const x of [3, 7.5, 12]) {
      // Clear the partition and the suspended A4 sign in the low wing.
      const lx = x === 7.5 && z === 32 ? 8.75 : x
      const lz = x === 3 && z === 9 ? 8 : z
      transfer.push({ ...source(lx, 3.82 - 0.0915, lz, 0xbcdeff, 24, 9), stripHalf: stripHalfLength * transferScale })
    }
  // Bake illumination at the exact GLB positions, including the four
  // shortened profiles on the bearing rows. No extra WebGL lights.
  const beams = [], strips = [], shortStrips = []
  for (let row = 0; row < 13; row++) {
    const bearing = row === 4 || row === 9
    const z = 1.6 + 2.8 * row + (bearing ? 0.2 : 0)
    const spans = bearing ? [[15.96, 25.39], [26.01, 30.05]] : [[14.95, 30.05]]
    for (const [left, right] of spans) beams.push({ left, right, z })
    // The window-side end cap stops 7 cm short of the mullion.
    for (const x of bearing ? [20.8, 28.25] : [16.8, 20.8, 24.8, 28.25]) strips.push([x, z])
    if (bearing) for (const x of [17.34, 24.26]) shortStrips.push([x, z])
  }
  const overhead = (length: number) => ([x, z]: number[]) => ({
    ...source(x, hallLensY, z, 0xbcdeff, 10 * length, 10),
    stripHalf: stripHalfLength * length,
  })
  const lamps = [...transfer, ...strips.map(overhead(1)), ...shortStrips.map(overhead(shortRatio))]
  return { lamps, transfer, transferScale, strips, shortStrips, beams }
}

const half = Math.PI / 2
// Wall centerline and outward yaw. The cage's local origin is the back of its plate.
const anchors = [
  [18, 28.28, half],
  [18, 23.3, half],
  [19.6, 13, 0],
  [22, 18.91, -half],
  [16.4, 22, Math.PI],
  [13, 13, 0],
  [8.6, 19, 0],
  [9, 26, Math.PI],
  [3.7, 16, 0],
  [0, 22.58, half],
  [2.7, 32, Math.PI],
  [10.78, 32, Math.PI],
  [12, 16.93, -half],
  [6.68, 16, Math.PI],
  [0, 11.38, half],
  [13.17, 10, 0],
  [21, 9.16, -half],
  [7.38, 7, 0],
  [3.2, 5.69, -half],
  [8.29, 0, 0],
  [12, 2.2, half],
  [18.89, 0, 0],
  [24, 7.25, -half],
  [14.5, 7, Math.PI],
]

// Lamp plates, grille gaskets and conduit seals sit flush on the wall.
// Skip a mount if a new opening leaves any of its width unsupported.
export function wallMounts(level: Level, locations: number[][], halfWidth: number) {
  const fixtures: [number, number, number][] = []
  for (const [x, z, yaw] of locations) {
    const vertical = Math.abs(yaw) === half
    const wall = level.walls.find((w) =>
      vertical
        ? w.w < w.d && w.x === x && Math.abs(z - w.z) + halfWidth <= w.d / 2
        : w.d < w.w && w.z === z && Math.abs(x - w.x) + halfWidth <= w.w / 2
    )
    if (!wall) continue
    const offset = (vertical ? wall.w : wall.d) / 2
    fixtures.push([x + Math.sin(yaw) * offset, z + Math.cos(yaw) * offset, yaw])
  }
  return fixtures
}

export function tunnelFixtures(level: Level) {
  return wallMounts(level, anchors, 0.11)
}

export function tunnelLights(level: Level) {
  const fixtures = tunnelFixtures(level)
  const lamps = fixtures.map(([x, z, a]) =>
    source(x + Math.sin(a) * 0.34, 2.09, z + Math.cos(a) * 0.34, 0xff983d, 25, 5.89)
  )
  lamps.push(source(22.84, 2.31, 24.53, 0x8acfff, 35, 7.55), source(20.25, 1.88, 24.9, 0x66c8ff, 11, 4.6))
  return { lamps, fixtures }
}
