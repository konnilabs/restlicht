import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'
import { partitionFinish } from './partition'

// A single swatch covers the entire 1,666 × 866 mm felt inset. Traces of
// old notices and both curled sheet shadows stay in the local board frame.
function felt() {
  return paint(1250, 650, (g) => {
    const rand = random(2117)
    const image = g.createImageData(1250, 650)
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (rand() - 0.5) * 55
      image.data[i] = 92 + n
      image.data[i + 1] = 119 + n
      image.data[i + 2] = 118 + n
      image.data[i + 3] = 255
    }
    g.putImageData(image, 0, 0)
    g.scale(1250 / 1666, 650 / 866)
    g.translate(833, 433)
    for (const [x, y, angle] of [[-148, -161, -0.02], [539, 93, 0.064], [-395, 198, 0.019]]) {
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      g.fillStyle = '#12282422'
      g.fillRect(-105, -148, 210, 297)
      for (let i = 0; i < 9; i++) {
        const u = (rand() - 0.5) * 180
        const v = (rand() - 0.5) * 25 - 127
        g.fillStyle = '#b7cfc68c'
        g.fillRect(u, v, 2, 3)
        g.fillStyle = '#21312fb5'
        g.fillRect(u, v, 2, 2)
      }
      g.restore()
    }
    // Top and bottom shadows have different depths under the extruded lip.
    for (const [x, y, depth] of [[0, -433, 24], [0, 433, 9], [-833, 0, 14], [833, 0, 14]]) {
      const edge = g.createLinearGradient(x, y, x - Math.sign(x) * depth, y - Math.sign(y) * depth)
      edge.addColorStop(0, '#091319ac')
      edge.addColorStop(1, '#09131900')
      g.fillStyle = edge
      g.fillRect(-833, -433, 1666, 866)
    }
    for (const [x, y, angle] of [[-490, 185, -0.045], [210, 100, 0.106]]) {
      g.save()
      g.translate(x, -y)
      g.rotate(-angle)
      g.fillStyle = '#1b282c'
      g.shadowColor = '#071013a8'
      g.shadowOffsetY = 8
      g.shadowBlur = 10
      g.fillRect(-104, -148, 208, 295)
      g.restore()
    }
  })
}

// Two A4 prints share the atlas. The spare margin carries the red pushpins.
function notices() {
  return paint(1150, 820, (g) => {
    g.scale(2.5, 2.5)
    g.fillStyle = '#fffdf8'
    g.fillRect(0, 0, 460, 328)
    g.fillStyle = '#b3361c'
    g.fillRect(164, 310, 132, 18)
    for (const [i, title] of ['Hausmitteilung', 'Raumbelegung'].entries()) {
      g.save()
      g.translate(10 + i * 230, 8)
      if (i) {
        g.fillStyle = '#edf2ee'
        g.fillRect(0, 0, 210, 297)
      }
      const pin = g.createRadialGradient(105, 31, 1, 105, 32, 15)
      pin.addColorStop(0, '#091923ac')
      pin.addColorStop(1, '#09192300')
      g.fillStyle = pin
      g.fillRect(90, 15, 30, 34)
      g.fillStyle = '#284357'
      for (let j = 0; j < 5; j++) g.fillRect(16 + j * 4, 17 + j, 3, 14 - 2 * j)
      g.fillRect(16, 49, 178, 1)
      g.fillRect(16, 270, 178, 0.6)
      g.font = 'bold 12px Arial, sans-serif'
      g.fillText(title, 16, 68)
      g.font = 'bold 6px Arial, sans-serif'
      g.fillText('VERWALTUNG', 147, 28)
      g.fillText('INTERN     /     ' + (i ? '12' : '07'), 16, 281)
      if (!i) {
        g.font = 'bold 8px Arial, sans-serif'
        g.fillText('Reinigung der Glasflächen', 16, 94)
        g.font = '7.4px Arial, sans-serif'
        const lines = [
          'Ab Montag werden die Fenster der Büroetage',
          'auch von innen gereinigt.',
          '',
          'Bitte räumen Sie vorher die Fensterbänke frei.',
          'Die Pflanzen können während der Reinigung',
          'im Flur stehen.',
          '',
          'Vielen Dank für Ihre Unterstützung.',
          '',
          'Ihre Hausverwaltung',
        ]
        lines.forEach((s, j) => g.fillText(s, 16, 114 + j * 10, 178))
      } else {
        g.fillRect(16, 86, 178, 14)
        const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr']
        for (let j = 0; j <= 6; j++) {
          const x = 16 + (178 / 6) * j
          g.fillStyle = '#496773'
          g.fillRect(x, 100, 0.6, 144)
          if (j && j <= days.length) {
            g.fillStyle = 'white'
            g.fillText(days[j - 1], x + 10, 95)
          }
        }
        g.fillStyle = '#2c495a'
        for (let j = 0; j <= 9; j++) {
          g.fillRect(16, 100 + j * 16, 178, 0.6)
          if (j < 9) g.fillText(String(j + 8).padStart(2, '0') + '.00', 24, 110 + j * 16)
        }
        g.fillStyle = '#caab57a8'
        g.fillRect(49, 134, 23, 28)
        g.fillRect(108, 198, 23, 12)
      }
      g.restore()
    }
  })
}

export function pinboardFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'PinboardMetal') return partitionFinish(mat)
  const cloth = mat.name === 'PinboardFelt'
  mat.map = cloth ? felt() : notices()
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  // Contact on the broad sheet and fabric faces is in the print itself.
  mat.vertexColors = false
  mat.color.setScalar(cloth ? 2.12 : 1.92)
}
