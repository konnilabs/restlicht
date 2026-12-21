import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

// UV crops in tools/blender/lockers.py. One atlas covers the whole bank,
// including the inactive screen. The doors themselves use the baked metal.
export function lockersFinish(mat: MeshStandardMaterial) {
  if (mat.name !== 'LockerPrint') return
  const map = paint(2048, 768, (g) => {
    const navy = '#182834'
    const cream = '#fff8e9'
    const amber = '#f8b946'
    g.fillStyle = navy
    g.fillRect(0, 0, 2048, 768)

    // Bilingual header in the terminal's sign colours, with a suitcase pictogram.
    g.fillStyle = amber
    g.fillRect(8, 0, 144, 114)
    g.fillRect(152, 103, 1890, 7)
    g.fillStyle = navy
    g.fillRect(49, 40, 62, 41)
    g.fillRect(38, 40, 7, 41)
    g.fillRect(115, 40, 7, 41)
    g.lineWidth = 6
    g.strokeStyle = navy
    g.strokeRect(66, 27, 28, 16)
    g.fillStyle = cream
    g.font = '800 73px "Manrope Variable"'
    g.fillText('Gepäckschließfächer', 198, 79, 792)
    g.fillStyle = '#b6d2e3'
    g.font = '550 56px "Manrope Variable"'
    g.fillText('Baggage lockers', 1058, 77, 478)
    g.fillStyle = amber
    g.font = '600 69px "IBM Plex Mono"'
    g.fillText('01 – 20', 1694, 80, 298)

    // Low, brushed kick plate. Use a fixed seed so wheel marks stay in place.
    const rand = random(542)
    g.fillStyle = '#83939b'
    g.fillRect(0, 120, 2048, 58)
    for (let i = 0; i < 980; i++) {
      g.fillStyle = rand() > 0.5 ? '#2337442a' : '#f6ffff28'
      g.fillRect(rand() * 2048, 123 + rand() * 52, 4 + rand() * 180, 0.7)
    }
    for (let i = 0; i < 44; i++) {
      const x = rand() * 2048
      const y = 144 + rand() * 27
      g.strokeStyle = rand() > 0.3 ? '#1f292f56' : '#f6ffff42'
      g.lineWidth = 0.8 + rand() * 3
      g.beginPath()
      g.moveTo(x, y)
      const dy = (rand() - 0.5) * 22
      g.quadraticCurveTo(x + 11, y + dy * 0.4 - 1, x + 8 + rand() * 39, y + dy)
      g.stroke()
    }

    // The same ten-door pattern repeats across the service column.
    g.textAlign = 'center'
    for (let i = 0; i < 20; i++) {
      const x = 10 + (i % 5) * 240
      const y = 208 + Math.floor(i / 5) * 136
      g.fillStyle = amber
      g.fillRect(x - 4, y - 4, 11, 124)
      g.fillStyle = cream
      g.font = '800 88px "Manrope Variable"'
      g.fillText(String(i + 1).padStart(2, '0'), x + 88, y + 90, 119)
      g.fillStyle = amber
      g.font = '600 39px "IBM Plex Mono"'
      g.fillText('MMLSSSMMML'[i % 10], x + 182, y + 73)
    }

    for (let i = 0; i < 12; i++) {
      const x = 1273 + (i % 3) * 120
      const y = 224 + Math.floor(i / 3) * 90
      g.font = '600 53px "IBM Plex Mono"'
      g.fillStyle = i === 9 || i === 11 ? amber : cream
      g.fillText('123456789C0#'[i], x, y + 58)
    }
    const glass = g.createLinearGradient(1770, 208, 1830, 466)
    glass.addColorStop(0, '#293d49')
    glass.addColorStop(0.55, '#142530')
    glass.addColorStop(0.56, '#0f1b23')
    glass.addColorStop(1, '#071016')
    g.fillStyle = glass
    g.fillRect(1594, 202, 428, 270)
    g.fillStyle = amber
    g.fillRect(1594, 484, 428, 168)
    g.fillStyle = navy
    g.font = '800 44px "Manrope Variable"'
    g.fillText('Außer Betrieb', 1808, 556, 375)
    g.font = '600 37px "Manrope Variable"'
    g.fillText('Out of service', 1808, 612, 375)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
}
