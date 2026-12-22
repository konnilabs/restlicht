import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'
import { partitionFinish } from './partition'

function dial(g: CanvasRenderingContext2D) {
  g.save()
  g.translate(256, 256)
  const paper = g.createRadialGradient(0, -4, 172, 0, 0, 230)
  paper.addColorStop(0, '#fff5dd')
  paper.addColorStop(0.82, '#eadbc1')
  paper.addColorStop(1, '#9d8b72')
  g.fillStyle = paper
  g.fillRect(-240, -240, 480, 480)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (let i = 0; i < 60; i++) {
    const t = (Math.PI * i) / 30
    g.fillStyle = '#172328'
    g.save()
    g.rotate(t)
    if (i % 5 === 0) g.fillRect(-4, -213, 8, 21)
    else g.fillRect(-1.5, -212, 3, 10)
    g.restore()
    if (i % 5) continue
    g.font = 'bold 47px Arial, sans-serif'
    g.fillText(String(i / 5 || 12), 160 * Math.sin(t), -160 * Math.cos(t) + 2)
    g.font = 'bold 22px Arial, sans-serif'
    g.fillStyle = '#973c2c'
    g.fillText(String(12 + (i / 5 || 12)), 112 * Math.sin(t), -112 * Math.cos(t))
  }
  g.font = 'bold 14px Arial, sans-serif'
  g.fillStyle = '#354449'
  g.fillText('KONTROLLUHR', 0, -55)
  // Soft contact below the two actual clock hands, set to 21:17.
  for (const [turn, length, width] of [[17 / 60, 202, 15], [(9 + 17 / 60) / 12, 129, 25]]) {
    g.save()
    g.translate(2, 6)
    g.rotate(turn * Math.PI * 2)
    g.filter = 'blur(3px)'
    g.fillStyle = '#3e332f66'
    g.fillRect(-width / 2, -length, width, length + 30)
    g.restore()
  }
  g.restore()
}

function card(g: CanvasRenderingContext2D, index: number) {
  g.save()
  g.translate(537 + 239 * index, 14)
  const edge = g.createLinearGradient(0, 126, 0, 199)
  edge.addColorStop(0, index ? '#f1d198' : '#f5e1b5')
  edge.addColorStop(1, '#9f835b')
  g.fillStyle = edge
  g.fillRect(-5, -5, 226, 263)
  g.fillStyle = '#243842'
  g.font = 'bold 19px Arial, sans-serif'
  g.fillText('ZEITKARTE', 12, 29)
  g.font = 'bold 26px monospace'
  g.fillText(index ? '06' : '02', 151, 30)
  g.font = 'bold 14px Arial, sans-serif'
  g.fillText('KOMMT', 28, 61)
  g.fillText('GEHT', 137, 61)
  for (let k = 0; k < 7; k++) g.fillRect(11, 40 + 28 * k, 194, 1.4)
  for (const x of [11, 108, 204]) g.fillRect(x, 40, 1.4, 168)
  g.fillStyle = '#853225'
  g.font = 'bold 21px monospace'
  const stamps = index ? ['07.54', '16.16', '08.12'] : ['08.07', '17.23', '07.58', '16.45', '08.03']
  stamps.forEach((s, j) => {
    g.save()
    g.translate(25 + (j % 2) * 98, 91 + Math.floor(j / 2) * 28)
    g.rotate(Math.sin(5 * j + index) * 0.06)
    g.fillText(s, 0, 0)
    g.restore()
  })
  g.restore()
}

// One shared sheet. Millimetre-scale raised print surfaces, two clipped
// paper corners and the recessed swatches are defined in timeclock.py.
function printSheet() {
  return paint(1024, 512, (g) => {
    g.fillStyle = '#f2e3c9'
    g.fillRect(0, 0, 1024, 512)
    dial(g)
    card(g, 0)
    card(g, 1)
    g.textAlign = 'center'
    g.fillStyle = '#17252c'
    g.font = 'bold 33px monospace'
    for (let i = 0; i < 8; i++) g.fillText('0' + (i + 1), 552 + 59 * i, 328)
    g.fillRect(538, 350, 460, 86)
    g.fillRect(769, 454, 235, 55)
    g.fillRect(534, 450, 52, 60)
    g.fillStyle = '#913620'
    g.fillRect(604, 450, 52, 60)
    g.fillStyle = '#faf0d2'
    g.font = 'bold 41px Arial, sans-serif'
    g.fillText('KOMMT', 659, 408)
    g.fillText('GEHT', 877, 408)
    g.fillRect(764, 367, 4, 51)
    g.font = 'bold 25px Arial, sans-serif'
    g.fillText('STEMPELKARTEN', 886, 493, 205)
  })
}

export function timeclockFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'TimeclockSteel') return partitionFinish(mat)
  if (mat.name === 'TimeclockPrint') {
    mat.map = printSheet()
    mat.map.flipY = false
    mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
    // Tiny recesses shade the dial and paper in the atlas instead.
    mat.vertexColors = false
    mat.color.setScalar(1.82)
  } else mat.color.multiplyScalar(1.85)
}
