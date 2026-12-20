import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

// A single unfolded sheet covers the end of the wall and both returns.
// Wear concentrates on the folds and near the lower edge.
function warningPaint() {
  const rand = random(5023)
  const map = paint(352, 608, (g) => {
    g.fillStyle = '#494e50'
    g.fillRect(0, 0, 352, 608)
    g.save()
    g.beginPath()
    g.rect(12, 72, 328, 464)
    g.clip()
    g.fillStyle = '#ffbf2f'
    for (let y = -330; y < 650; y += 132) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(352, y + 284)
      g.lineTo(352, y + 350)
      g.lineTo(0, y + 66)
      g.closePath()
      g.fill()
    }
    g.restore()
    // Smudges around the countersinks and bare steel on the exposed bends.
    for (const x of [34.4, 126.4, 225.6, 317.6]) {
      for (const y of [38.4, 569.6]) {
        const shade = g.createRadialGradient(x, y, 8, x, y, 19)
        shade.addColorStop(0, 'rgba(27,20,13,.75)')
        shade.addColorStop(1, 'rgba(27,20,13,0)')
        g.fillStyle = shade
        g.fillRect(x - 19, y - 19, 38, 38)
      }
    }
    for (const x of [94, 258]) {
      g.fillStyle = 'rgba(202,201,187,.2)'
      g.fillRect(x - 1, 0, 2, 608)
      for (let i = 0; i < 50; i++) {
        const y = 604 * Math.sqrt(rand())
        const width = 2 + rand() ** 3 * 20
        const h = 2 + rand() * 5
        for (let j = 0; j < h; j++) {
          g.fillStyle = j === 0 ? '#aaa598' : '#665d50'
          g.fillRect(x - width * rand(), y + j, width * rand() + 1, 1)
        }
      }
    }
    for (let i = 0; i < 2500; i++) {
      const bend = rand() < 0.6
      const x = bend ? (rand() < 0.5 ? 94 : 258) + (rand() - 0.5) * 13 : rand() * 352
      const y = 608 * Math.sqrt(rand())
      const d = rand() ** 5
      g.fillStyle = rand() < 0.6 ? '#53504a' : '#979589'
      g.globalAlpha = 0.34 + rand() * 0.61
      g.fillRect(x, y, 0.5 + 2.7 * d, 0.6 + rand() * 3)
    }
    g.globalAlpha = 1
    const pixels = g.getImageData(0, 0, 352, 608)
    for (let y = 0; y < 608; y++) {
      const streak = 1 - rand() ** 6 * 0.07 - (y / 608) ** 4 * 0.2
      for (let x = 0; x < 352; x++) {
        const i = (352 * y + x) * 4
        const grain = 24 * (rand() - 0.5)
        for (let c = 0; c < 3; c++) pixels.data[i + c] = streak * pixels.data[i + c] + grain
      }
    }
    g.putImageData(pixels, 0, 0)
  })
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  map.flipY = false
  return map
}

export function guardFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'GuardSocket') return
  if (mat.name === 'GuardPaint') {
    mat.map = warningPaint()
    mat.color.setScalar(1)
  }
  mat.customProgramCacheKey = () => 'guard-steel'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float reflection = smoothstep(.5,.85,ray.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.28 + .2 * abs(metalN.z));
       reflectedLight.indirectSpecular += vColor.rgb * abs(metalN.x * metalN.z) * .045;
       reflectedLight.indirectSpecular += vColor.rgb * metalnessFactor * reflection * .12;`
    )
  }
}
