import type { Kit } from './kit'
import { paint } from './textures'

export function gatePrint(number: string) {
  return paint(640, 640, (g) => {
    g.fillStyle = '#162638'
    g.fillRect(0, 0, 640, 640)
    g.textAlign = 'center'
    g.font = '700 84px "Manrope Variable"'
    g.fillStyle = '#e9eff3'
    g.fillText('Gate', 320, 122)
    g.font = '800 426px "Manrope Variable"'
    g.fillStyle = '#ffc65a'
    g.fillText(number, 320, 518, 578)
    g.fillRect(46, 591, 548, 8)
  })
}

export function gateplates(k: Kit) {
  // Keep B2 on the approach side of its pillar. The old centre was directly behind it.
  const wall = 15.1, y = 2.86, yaw = Math.PI / 2
  for (const [number, z] of [
    ['B2', 14.85],
    ['B3', 23.5],
    ['B4', 36],
  ] as const) {
    k.model('gateplate', wall, y, z, yaw)
    // Print 2 mm above the enamel face and below the rolled rim.
    k.picture(gatePrint(number), wall + 0.067, y, z, 1.66, 1.66, yaw, 0.92)
  }
}
