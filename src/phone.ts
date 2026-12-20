import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

// One atlas for the keycaps, extension label, speaker and unlit LCD.
// The UV islands in tools/blender/phone.py leave gutters for the bevels.
export function phoneFinish(mat: MeshStandardMaterial) {
  if (mat.name !== 'PhonePrint') {
    mat.color.multiplyScalar(1.46)
    return
  }
  mat.map = paint(512, 512, (g) => {
    g.fillStyle = '#43505a'
    g.fillRect(0, 0, 512, 512)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const digits = '123456789*0#'
    const letters = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '', '+', '']
    for (let i = 0; i < digits.length; i++) {
      const x = 40 + (i % 3) * 80
      const y = 32 + Math.floor(i / 3) * 64
      g.fillStyle = '#d7d9d4'
      g.fillRect(x - 40, y - 32, 80, 64)
      g.fillStyle = '#1f292f'
      g.font = 'bold 32px sans-serif'
      g.fillText(digits[i], x, y - (letters[i] ? 6 : 0))
      g.font = 'bold 12px sans-serif'
      g.fillText(letters[i], x, y + 15)
    }
    g.font = 'bold 22px sans-serif'
    for (const [i, label] of ['M1', 'M2', 'M3', 'R', 'STOP'].entries()) {
      g.fillStyle = i === 4 ? '#ca563e' : i === 3 ? '#37767b' : '#92a4ad'
      g.fillRect(244, 50 * i, 160, 50)
      g.fillStyle = i >= 3 ? '#f3f5ef' : '#19242b'
      g.fillText(label, 324, 26 + 50 * i)
    }
    for (const [i, label] of ['−', 'OK', '+'].entries()) {
      g.fillStyle = '#738390'
      g.fillRect(410, 62 * i, 100, 58)
      g.fillStyle = '#f3f5ef'
      g.fillText(label, 460, 28 + 62 * i)
    }
    g.fillStyle = '#d9d9c8'
    g.fillRect(135, 268, 370, 44)
    g.fillStyle = '#28333a'
    g.font = 'bold 24px monospace'
    g.fillText('ZENTRALE  0    INTERN  04', 320, 291, 310)

    // The polarized glass catches a band of overhead light even without power.
    const glass = g.createLinearGradient(64, 340, 329, 503)
    glass.addColorStop(0, '#162423')
    glass.addColorStop(0.42, '#354b45')
    glass.addColorStop(0.43, '#293e39')
    glass.addColorStop(1, '#1d312c')
    g.fillStyle = glass
    g.fillRect(0, 330, 384, 182)
    g.strokeStyle = '#0c1819'
    g.lineWidth = 6
    g.strokeRect(12, 340, 360, 152)
    for (let i = 0; i < 10; i++) {
      g.fillStyle = '#151d24'
      g.fillRect(404, 336 + i * 16, 88, 8)
      g.fillStyle = '#7e8d95'
      g.fillRect(404, 344 + i * 16, 88, 2)
    }
  })
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  mat.color.setScalar(1.65)
}
