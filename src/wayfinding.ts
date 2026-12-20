import { paint } from './textures'
import type { Kit } from './kit'

// Original gate graphics, rasterised locally once when building the terminal.
export function departureBoard(zone: string) {
  return paint(1200, 680, (g) => {
    g.fillStyle = '#13202a'
    g.fillRect(0, 0, 1200, 680)
    g.fillStyle = '#f8b946'
    g.fillRect(0, 0, 162, 122)
    g.fillRect(0, 121, 1200, 4)
    g.fillStyle = '#13202a'
    g.font = '800 95px "Manrope Variable"'
    g.fillText(zone, 44, 96)
    g.fillStyle = '#eff4f1'
    g.font = '700 63px "Manrope Variable"'
    g.fillText('Abflug', 202, 86)
    g.font = '500 43px "Manrope Variable"'
    g.fillStyle = '#add3f2'
    g.fillText('Departures', 446, 84)
    g.font = '500 48px "IBM Plex Mono"'
    g.fillStyle = '#f8b946'
    g.fillText('05:42', 985, 80)
    for (const [i, name] of ['OSLO', 'LISBOA', 'BERLIN', 'HELSINKI', 'TOULOUSE', 'REYKJAVÍK'].entries()) {
      const y = 136 + i * 90
      g.fillStyle = i % 2 ? '#1f313e' : '#142734'
      g.fillRect(0, y, 1200, 87)
      g.fillStyle = '#e7e9eb'
      const t = zone === 'A' ? 0 : 13
      const mins = i * 12 + t
      g.fillText('0' + (6 + Math.floor(mins / 60)) + ':' + String(mins % 60).padStart(2, '0'), 46, y + 62)
      g.fillText(name, 266, y + 62)
      g.fillStyle = '#96b4c7'
      g.fillText('RL ' + (318 + i * 31 + t), 725, y + 62)
      g.fillStyle = '#f8b946'
      g.fillText(zone + (i + 1), 1054, y + 62)
    }
  })
}
function frieze(zone: string, accent: string) {
  return paint(1400, 588, (g) => {
    g.fillStyle = '#102939'
    g.fillRect(0, 0, 1400, 588)
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = i > 3 ? accent : '#8fb5bd'
      g.lineWidth = 28
      g.beginPath()
      g.moveTo(500, 610 + i * 42)
      g.lineTo(846, 173 + i * 42)
      g.quadraticCurveTo(900, 100 + i * 42, 981, 100 + i * 42)
      g.lineTo(1420, 100 + i * 42)
      g.stroke()
    }
    g.fillStyle = accent
    g.font = '800 394px "Manrope Variable"'
    g.fillText(zone, 113, 412)
    g.fillStyle = '#e6e9d8'
    g.font = '600 55px "Manrope Variable"'
    g.fillText('T E R M I N A L', 115, 510)
  })
}
export function terminalArt(k: Kit) {
  const A = frieze('A', '#ffbe55'),
    B = frieze('B', '#78dcca'),
    C = frieze('C', '#f47155')
  k.picture(A, 11.44, 1.92, 5.888, 3.8, 1.59, Math.PI)
  k.picture(A, 0.112, 1.8, 3.88, 3.52, 1.48, Math.PI / 2)
  k.picture(C, 14.888, 1.9, 35.8, 3.35, 1.4, -Math.PI / 2)
  k.picture(B, 12.25, 1.88, 13.888, 4.59, 1.93, Math.PI)
  k.picture(B, 20.116, 2.38, 10.117, 5.65, 2.37, 0, 0.66)
  // Wall pivots. A sits between the exit and the return at x=9.7.
  // B occupies the complete wall bay between z=23.1 and the opening at 27.
  k.model('departure', 7.5, 1.76, 0.1, 0, 'A', 1.17)
  k.model('departure', 14.9, 1.95, 25.05, -Math.PI / 2, 'B')
  k.model('departure', 4.4, 1.95, 11.6, -Math.PI / 2, 'B')
  k.model('departure', 12.6, 1.92, 6.1, 0, 'A', 1.18)
  // Toe rail and coloured reveals carry the zone colours into the transfer wing.
  for (const a of k.level.walls) {
    if (a.x > 15 || Math.max(a.w, a.d) < 2) continue
    for (const y of [0.23, 0.32]) k.box(a.x, y, a.z, a.w + 0.034, 0.052, a.d + 0.034, y < 0.3 ? 0x394857 : 0x5b858d)
    if (a.z < 7 && a.d <= 0.2 && a.w > 3) {
      for (let x = a.x - a.w / 2 + 0.24; x < a.x + a.w / 2; x += 1.36)
        k.box(x, 1.91, a.z, 0.018, 3.82, 0.207, 0x697581)
    }
  }
}
