import { hallLights, hallLensY, shortRatio } from './lightstrip'
import { parkedTug } from './tug'
import { terminalArt } from './wayfinding'
import { gateplates } from './gateplates'
import { baggageSizer } from './sizer'
import { base } from './architecture'
import { lamp } from './light'
import { cartPitch } from './levels'
import { paint } from './textures'
import type { Level } from './types'

export function closedSign() {
  return paint(1024, 256, (g) => {
    g.fillStyle = '#172d3a'
    g.fillRect(0, 0, 1024, 256)
    g.fillStyle = '#f0654f'
    g.beginPath()
    g.arc(136, 128, 83, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#f5f7f5'
    g.fillRect(80, 112, 112, 32)
    g.font = '800 88px "Manrope Variable"'
    g.fillText('GESCHLOSSEN', 274, 126, 710)
    g.fillStyle = '#acc5d4'
    g.font = '600 58px "Manrope Variable"'
    g.fillText('CLOSED', 277, 206)
  })
}

export function buildAirport(level: Level) {
  const transfer = []
  const transferScale = 2.68 / 2.98
  for (const z of [3, 9, 16, 20, 26, 32, 36])
    for (const x of [3, 7.5, 12]) {
      // Clear the partition and the suspended A4 sign in the low wing.
      const lx = x === 7.5 && z === 32 ? 8.75 : x
      const lz = x === 3 && z === 9 ? 8 : z
      transfer.push({ ...lamp(lx, 3.82 - 0.0915, lz, 0xbcdeff, 24, 9), stripHalf: 1.44 * transferScale })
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
    ...lamp(x, hallLensY, z, 0xbcdeff, 10 * length, 10),
    stripHalf: 1.44 * length,
  })
  const k = base(level, [...transfer, ...strips.map(overhead(1)), ...shortStrips.map(overhead(shortRatio))])
  parkedTug(k)
  for (const { x, z, kind, yaw } of level.obstacles) {
    if (kind === 'bench') {
      // Two window bays use the same feet and collision box as the three-seater.
      const charging = x === 27.06 && (z === 15.85 || z === 29.85)
      k.model(charging ? 'chargebench' : 'bench', x, 0, z, yaw)
    }
    if (kind === 'sizer') baggageSizer(k, x, z, yaw)
    if (kind === 'cart') {
      for (const offset of [-cartPitch, 0, cartPitch]) k.model('cart', x, 0, z + offset, yaw)
    }
    if (kind === 'counter') {
      k.model('counter', x, 0, z, yaw)
      // Printed insert, 2 mm in front of the status anchor.
      k.picture(closedSign(), x + Math.sin(yaw) * 0.48, 0.581, z + Math.cos(yaw) * 0.48, 1.28, 0.32, yaw, 0.87)
    }
    if (kind === 'pillar') k.model('pillar', x, 0, z)
  }
  // Low transfer wing with open thresholds under a continuous fascia.
  k.plane(7.5, 3.82, 19, 15, 38, 0, Math.PI / 2, 0xb4bdc7, 'ceiling', 1.8, 0.25)
  // Project the fascia 2 cm past the wall and below the ceiling. At B4
  // the old flush faces flickered against the end of the cross wall.
  k.box(15, 5.525, 19, 0.24, 3.45, 38, 0x697581)
  for (const { left, right, z } of beams) {
    const x = (left + right) / 2
    k.box(x, 6.89, z, right - left, 0.54, 0.26, 0x778893)
    k.box(x, 6.59, z, right - left, 0.094, 0.39, 0x4c5c6e)
  }
  hallLights(k, strips, shortStrips)
  for (const { x, y, z } of transfer) k.model('lightstrip', x, y, z, 0, '', [transferScale, 1, 1])
  for (const x of [19.08, 22.69]) k.box(x, 0.004, 24, 0.039, 0.006, 27.8, 0x465366, 0.61)
  for (const [x, z, id, yaw] of [
    [20.85, 29, 'B4↑', 0],
    [20.85, 19, 'B2←', 0],
    [23, 11, 'B6→', 0],
    [13, 17.4, 'A2↑', Math.PI / 2],
    [6.8, 15.3, 'A1↑', 0],
    [13, 30.5, 'C2↑', Math.PI / 2],
    [3, 9, 'A4↑', 0],
    [17, 8, 'B1↑', Math.PI / 2],
  ] as const) {
    const y = x < 15 ? 3.0 : 3.43
    k.model('sign', x, y, z, yaw, id)
    if (x > 15)
      for (const s of [-1, 1])
        k.pipe(x + Math.cos(yaw) * s * 0.812, 5.73, z - Math.sin(yaw) * s * 0.812, 0.026, 3.04, 'y', 0x232e39)
  }
  // The hall arrays sit on the projecting fascia, 2 cm beyond the
  // gate walls. The transfer wing has its own lower, unobstructed mount.
  for (const z of [14.85, 23.5, 36]) k.model('speaker', 15.12, 5.1, z, Math.PI / 2)
  k.model('speaker', 9.8, 3.2, 20.2, Math.PI / 2)
  gateplates(k)
  terminalArt(k)
  // The recessed newsstand faces the west transfer aisle. Its lower edge
  // clears the skirting by 10 mm, well inside the player's wall margin.
  k.model('kiosk', 0.1, 1.725, 19, Math.PI / 2)
  return k
}
