import type { Level, Place, Pose, Prop, Rect } from '../../src/types'
import { cartPitch, pose, random } from '../../src/levels'

// Axial runs include the corner caps. All measurements are in metres.
function plan(
  id: Place,
  name: string,
  time: string,
  seed: number,
  width: number,
  depth: number,
  ceiling: number,
  start: Pose,
  exit: Pose
) {
  const walls: Rect[] = [],
    obstacles: Prop[] = []
  const level: Level = {
    id,
    name,
    time,
    seed,
    version: 2,
    width,
    depth,
    ceiling,
    start,
    exit,
    walls,
    obstacles,
  }
  function h(z: number, ...pairs: number[]) {
    for (let i = 0; i < pairs.length; i += 2) {
      const a = pairs[i],
        b = pairs[i + 1]
      walls.push({ x: (a + b) / 2, z, w: b - a + 0.18, d: 0.2 })
    }
  }
  function v(x: number, ...pairs: number[]) {
    for (let i = 0; i < pairs.length; i += 2) {
      const a = pairs[i],
        b = pairs[i + 1]
      walls.push({ x, z: (a + b) / 2, w: 0.2, d: b - a + 0.18 })
    }
  }
  function item(kind: Prop['kind'], x: number, z: number, w: number, d: number, yaw = 0) {
    obstacles.push({ kind, x, z, w, d, yaw })
  }
  h(0, 0, width)
  h(depth, 0, width)
  v(0, 0, depth)
  v(width, 0, depth)
  for (const s of [-1, 1]) walls.push({ x: exit.x + s * 1.31, z: (exit.z + 0.15) / 2, w: 0.2, d: exit.z + 0.15 })
  return { level, h, v, item, rand: random(seed) }
}

export function office(seed = 2117) {
  const { level, h, v, item, rand } = plan(
    'office',
    'Office',
    '21:17',
    seed,
    20,
    25,
    3.06,
    pose(9, 22.7, 0, -0.045),
    pose(17.5, 1.1)
  )
  h(13, 0, 7.88, 10.12, 20)
  h(8, 3.6, 13, 16, 20)
  v(6, 8, 9, 11.4, 13)
  v(12, 8, 13)
  v(14, 3, 8)
  h(4, 0, 4, 6.6, 11)
  v(9, 4, 6)
  v(3, 17, 21.5)
  v(17.7, 16, 25)
  h(20, 14.4, 17.7)
  item('copier', 9.35, 8.83, 1.28, 0.87)
  item('shredder', 8.25, 8.98, 0.43, 0.39)
  item('cabinet', 11.4, 10.6, 0.8, 2.4, -Math.PI / 2)
  item('cabinet', 1.8, 4.54, 2.4, 0.8)
  for (const z of [16.4, 20.2, 23.72])
    for (const x of [5.45, 12.58]) {
      item('desk', x, z, 3.48, 1.14)
      for (const side of [-1, 1]) {
        item('chair', x + side * (0.78 + rand() * 0.16), z - 1.09, 0.78, 0.78, rand() * 0.94 - 0.47)
      }
    }
  for (const [x, z] of [
    [4.8, 1.89],
    [10.95, 2.03],
    [17.12, 5.05],
  ]) {
    item('desk', x, z, 3.48, 1.14)
    item('chair', x - 0.81, z - 1.08, 0.78, 0.78, -0.4)
  }
  for (const [x, z] of [
    [6.92, 13.65],
    [13.2, 13.7],
    [1, 24],
    [5.3, 8.69],
    [13.3, 4.8],
    [19, 7.35],
    [1, 1],
  ])
    item('plant', x, z, 0.65, 0.65)
  return level
}

export function airport(seed = 542) {
  const { level, h, v, item } = plan(
    'airport',
    'Airport',
    '05:42',
    seed,
    30,
    38,
    7.25,
    pose(21, 35.9, -0.14, -0.035),
    pose(4, 1.2)
  )
  v(15, 0, 2.4, 10, 16, 20, 27, 32, 38)
  h(10, 15, 24, 27.7, 30)
  h(6, 0, 19.5, 23, 26)
  h(14, 0, 4.5, 8, 15)
  h(23, 3.65, 15)
  h(28, 0, 6.4, 10, 15)
  v(9.7, 0, 3.5, 6, 10.65, 17.4, 23)
  v(7, 28, 34.4)
  v(4.5, 9.3, 14)
  h(34, 11, 15)
  for (const z of [13, 20, 27, 34]) {
    item('pillar', 25.7, z, 0.85, 0.85)
    item('pillar', 15.65, z, 0.85, 0.85)
  }
  for (const z of [15.85, 17.25, 22.85, 24.25, 29.85, 31.25])
    for (const x of [17.34, 24.75, 27.06]) item('bench', x, z, 2.12, 0.84, z % 7 > 2.5 ? 0 : Math.PI)
  // Keep a 90 cm staff aisle between the counter and the Terminal B graphic.
  item('counter', 18.6, 11.52, 3.4, 1.04)
  // The tapered carts nest in a single bay along the B6 window.
  item('cart', 29.1, 8.12, 0.64, 1.02 + 2 * cartPitch)
  item('sizer', 28.75, 10.45, 0.88, 0.52)
  for (const [x, z] of [
    [4, 32],
    [4, 33.4],
    [6.6, 20.55],
    [12.25, 9.6],
    [18, 3.6],
    [22, 3.6],
    [26, 3.6],
  ])
    item('bench', x, z, 2.12, 0.84)
  return level
}
export function tunnels(seed = 208) {
  const { level, h, v, item } = plan(
    'tunnels',
    'Tunnels',
    '02:08',
    seed,
    24,
    32,
    3.42,
    pose(19.95, 30.28, 0, -0.055),
    pose(1.65, 1.23)
  )
  v(18, 13, 19, 21.8, 32)
  v(22, 17, 23.1, 26, 32)
  h(17, 21, 24)
  h(13, 12, 24)
  h(22, 8, 12, 14.65, 18)
  v(14.65, 22, 29)
  h(26, 3, 11.8)
  v(8, 26, 29.5)
  v(5, 16, 19, 21.7, 26)
  h(16, 0, 9.5)
  v(9.5, 10, 16)
  h(19, 5, 12)
  v(12, 16, 19)
  v(15, 13, 18.75)
  h(10, 3.2, 18, 21, 24)
  v(21, 3, 10)
  v(3.2, 0, 7.55)
  h(7, 6, 18)
  v(6, 3, 7)
  h(4, 9, 14.5, 17.5, 21)
  v(12, 0, 4)
  v(3.2, 10, 13)
  for (const [x, z] of [
    [16.32, 21.14],
    [2.3, 18.6],
    [2.3, 21.4],
    [6.25, 12.6],
    [15.4, 9],
    [7.9, 1.7],
    [21.5, 14.85],
  ])
    item('pump', x, z, 2.16, 1.24, [21.14, 18.6, 9].includes(z) ? Math.PI : 0)
  for (const [x, z] of [
    [13.6, 28.5],
    [1, 30.9],
    [16.8, 17.9],
    [23.15, 31.25],
    [4.1, 17.2],
    [11.3, 7.95],
  ])
    item('crate', x, z, 1.12, 1.12)
  return level
}
