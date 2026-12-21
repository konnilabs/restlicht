import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { partitionFinish } from './partition'
import { paint } from './textures'

// A single piece of pale ash with long, slightly meandering growth rings.
function ash() {
  return paint(1024, 160, (g) => {
    const rand = random(825)
    const board = g.createImageData(1024, 160)
    for (let x = 0; x < 1024; x++) {
      const curve = 4 * Math.sin(x / 103) + 1.65 * Math.cos(x / 59)
      for (let y = 0; y < 160; y++) {
        const ring = y + curve * Math.sin(y / 37) + 1.8 * Math.cos(y / 8 + x / 215)
        const pore = Math.pow(Math.max(0, Math.sin(ring * 1.05)), 7)
        const l = 235 - 34 * pore + 9 * Math.sin(ring * 0.41) + (rand() - 0.5) * 22
        const p = (y * 1024 + x) * 4
        board.data[p] = l
        board.data[p + 1] = l - pore * 9
        board.data[p + 2] = l - pore * 18
        board.data[p + 3] = 255
      }
    }
    g.putImageData(board, 0, 0)
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rand() > 0.5 ? '#59372728' : '#fff9e963'
      g.fillRect(rand() * 1024, rand() * 160, rand() * 9, 0.8)
    }
  })
}

// UV height on both tails starts at the hem. The two ivory stripes follow
// the drape, while the ribs run lengthwise all the way over the hook.
function wool() {
  return paint(192, 1024, (g) => {
    const rand = random(528)
    const yarn = g.createImageData(192, 1024)
    for (let y = 0; y < 1024; y++) {
      const cream = (y >= 53 && y < 73) || (y >= 85 && y < 91)
      const dark = (y >= 40 && y < 100) || y < 6
      const color = cream ? [237, 197, 149] : dark ? [96, 36, 27] : [194, 80, 39]
      for (let x = 0; x < 192; x++) {
        const rib = Math.cos(x * Math.PI / 3)
        const loop = Math.cos(y * Math.PI / 2 + Math.abs((x % 6) - 3))
        const f = 1 + rib * 0.1 + loop * 0.065 + (rand() - 0.5) * 0.28
        const p = (y * 192 + x) * 4
        yarn.data[p] = color[0] * f
        yarn.data[p + 1] = color[1] * f
        yarn.data[p + 2] = color[2] * f
        yarn.data[p + 3] = 255
      }
    }
    g.putImageData(yarn, 0, 0)
  })
}

export function coatrackFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'CoatrackSteel') return partitionFinish(mat)
  const cloth = mat.name === 'CoatrackWool'
  mat.map = cloth ? wool() : ash()
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  if (cloth) mat.color.setScalar(2.12)
  else mat.color.multiplyScalar(1.86)
}
