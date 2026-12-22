import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

export function ladderFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'LadderZinc') mat.color.multiplyScalar(1.45)
  if (mat.name !== 'LadderGuard') return

  // All folds and raised ribs share one projection onto the 440 × 1340 mm
  // sheet. The sign is part of the coating and follows the room lighting.
  const map = paint(352, 1072, (g) => {
    const rand = random(527)
    g.scale(0.8, 0.8)
    const coat = g.createLinearGradient(0, 0, 0, 1340)
    coat.addColorStop(0, '#657777')
    coat.addColorStop(0.6, '#526462')
    coat.addColorStop(1, '#474d46')
    g.fillStyle = coat
    g.fillRect(0, 0, 440, 1340)

    // Faded climbing prohibition pictogram above the lock.
    g.save()
    g.translate(220, 256)
    const red = '#b63826'
    g.fillStyle = '#ddd8bd'
    g.beginPath()
    g.arc(0, 0, 108, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = g.fillStyle = '#232726'
    g.lineCap = g.lineJoin = 'round'
    function line(width: number, x: number, y: number, ...points: [number, number][]) {
      g.lineWidth = width
      g.beginPath()
      g.moveTo(x, y)
      for (const [u, v] of points) g.lineTo(u, v)
      g.stroke()
    }
    for (const x of [19, 51]) line(7, x, 66, [x, -65])
    for (let y = -54; y < 62; y += 25) line(6, 19, y, [51, y])
    g.beginPath()
    g.arc(-13, -53, 14, 0, Math.PI * 2)
    g.fill()
    line(22, -17, -25, [-32, 11])
    line(12, -16, -24, [4, -15], [21, -48])
    line(13, -31, 10, [-40, 35], [-19, 62])
    line(13, -28, 12, [0, 7], [18, 37])
    g.strokeStyle = red
    g.lineWidth = 18
    g.beginPath()
    g.arc(0, 0, 96, 0, Math.PI * 2)
    g.stroke()
    line(19, -67, -67, [67, 67])
    g.restore()
    g.fillStyle = '#242c2b'
    g.fillRect(88, 392, 264, 65)
    g.fillStyle = '#d7d4be'
    g.textAlign = 'center'
    g.font = '800 43px "Manrope Variable", sans-serif'
    g.fillText('GESPERRT', 220, 440, 228)

    // Water streaks, fine scratches and exposed metal at the returns.
    for (let i = 0; i < 350; i++) {
      g.fillStyle = rand() < 0.5 ? '#1722250f' : '#cbb8960d'
      g.fillRect(rand() * 440, rand() * 1340, rand() * 4, rand() * 370)
    }
    for (let i = 0; i < 2700; i++) {
      const x = rand() * 440
      const y = rand() * 1340
      const worn = x < 12 || x > 428 || y < 14 || y > 1326
      g.fillStyle = worn ? (rand() > 0.5 ? '#bab59d' : '#74482d') : '#141c202f'
      g.fillRect(x, y, rand() * 2.8, rand() * (worn ? 12 : 3))
    }
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
  mat.color.setScalar(1.65)
}
