import { floorFinish } from './materials'
import { exitLight } from './classicLamps'
import { exitSurround } from './portal'
import { Kit } from './kit'
import type { Level, Rect } from './types'
import { lamp, type Lamp } from './light'
import { airfield } from './airfield'
import { city } from './city'

export function base(level: Level, lamps: Lamp[], openings: readonly Rect[] = []) {
  const { width: w, depth: d, ceiling: h, id, exit: e } = level
  const off = id === 'office',
    air = id === 'airport',
    tun = id === 'tunnels'
  const exit = exitLight(level)
  lamps.push(lamp(exit.x, exit.y, exit.z, exit.color, exit.power, exit.range))
  const k = new Kit(level, lamps)
  k.plane(
    w / 2,
    0,
    d / 2,
    w,
    d,
    0,
    -Math.PI / 2,
    off ? 0x757f92 : air ? 0xc1bcb3 : 0x666464,
    floorFinish(id),
    off ? 0.98 : 1.75,
    air ? 0.094 : 0.105,
    openings
  )
  k.plane(
    w / 2,
    h,
    d / 2,
    w,
    d,
    0,
    Math.PI / 2,
    tun ? 0x666c6d : 0xc9d2d7,
    tun ? 'concrete' : off ? 'ceiling' : 'metal',
    off ? 1.25 : 1.95,
    0.28
  )
  for (const { x, z, w, d, clearance } of level.lowCeilings ?? []) {
    // Use the simulation's exact clearance for the underside of a low passage.
    const thickness = h - clearance
    if (thickness <= 0) continue
    const col = tun ? 0x9b9891 : air ? 0xb9c3cc : 0xbac7cd
    const finish = tun ? 'concrete' : air ? 'metal' : 'plaster'
    k.plane(x, clearance, z, w, d, 0, Math.PI / 2, col, finish, 1.75)
    for (const s of [-1, 1]) {
      const mid = clearance + thickness / 2
      k.plane(x + (s * w) / 2, mid, z, d, thickness, (s * Math.PI) / 2, 0, col, finish, 1.75)
      k.plane(x, mid, z + (s * d) / 2, w, thickness, s > 0 ? 0 : Math.PI, 0, col, finish, 1.75)
    }
  }
  for (const a of level.walls) {
    if (a.w === 0.2 && a.d === e.z + 0.15) continue // GLB exit uprights
    const vertical = a.w < a.d
    const glazing = vertical && ((off && a.x === 0) || (air && a.x === w))
    const col = tun ? 0x9b9891 : air ? 0xb9c3cc : 0xbac7cd
    const face = (x: number, z: number, length: number, yaw: number) => {
      // Muted blue-grey plaster on the hall side of the gate wall keeps
      // the sunrise reflected below B3 and B4 from washing out the numbers.
      const gateWall = air && vertical && a.x === 15 && a.z > 10 && yaw === Math.PI / 2
      k.plane(x, h / 2, z, length, h, yaw, 0, gateWall ? 0x87909a : col, tun ? 'concrete' : 'plaster', tun ? 1.74 : 2.6, 0.19)
    }
    for (const s of [-1, 1]) {
      if (!glazing) face(a.x + (s * a.w) / 2, a.z, a.d, (s * Math.PI) / 2)
      if (!glazing) face(a.x, a.z + (s * a.d) / 2, a.w, s > 0 ? 0 : Math.PI)
    }
    k.box(a.x, 0.07, a.z, a.w + 0.032, 0.14, a.d + 0.032, tun ? 0x383c3b : 0x384553)
    if (!glazing) k.box(a.x, h - 0.045, a.z, a.w + 0.045, 0.09, a.d + 0.045, 0x495661)
  }
  if (!tun) {
    const x = off ? 0 : w
    if (off) city(k)
    else airfield(k)
    k.box(x, 0.16, d / 2, 0.39, 0.32, d, 0x4c5560)
    k.box(x, h - 0.18, d / 2, 0.39, 0.36, d, 0x414951)
    k.box(x, air ? 3.68 : 2.36, d / 2, 0.24, 0.12, d, 0x283440)
    for (let z = air ? 1.6 : 0; z <= d + 0.05; z += air ? 2.8 : 1.56)
      k.box(x, h / 2, z, air ? 0.38 : 0.24, h, air ? 0.17 : 0.083, 0x283540)
    if (off) {
      for (let y = 2.22; y <= 2.86; y += 0.073) k.box(0.13, y, d / 2, 0.09, 0.017, d, 0x848991, 0, 0, -0.5)
      k.box(0.13, 2.184, d / 2, 0.09, 0.032, d, 0x556374)
      for (let z = 0.21; z < d; z += 1.56)
        k.box(0.173, 2.45, z, 0.004, 0.53, 0.009, 0x818e9e)
    }
  }
  k.model('exit', e.x, 0, e.z)
  exitSurround(k)
  return k
}
