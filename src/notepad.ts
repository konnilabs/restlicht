import {
  BufferGeometry,
  ClampToEdgeWrapping,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type MeshStandardMaterial,
} from 'three'
import type { Kit } from './kit'
import { paint } from './textures'

/** One shared contact gradient. Keep each block clear of the mouse to its left. */
export function notepads(k: Kit, positions: [number, number][]) {
  if (!positions.length) return
  const p: number[] = [],
    colors: number[] = [],
    index: number[] = []
  // Three octagonal rings soften the corners outside the cardboard backing.
  for (const [r, opacity] of [[-0.002, 0.76], [0.002, 0.34], [0.012, 0]]) {
    const w = 0.105 + r,
      d = 0.1485 + r,
      c = 0.003 + r * 0.7
    p.push(-w + c, 0, -d, w - c, 0, -d, w, 0, -d + c, w, 0, d - c)
    p.push(w - c, 0, d, -w + c, 0, d, -w, 0, d - c, -w, 0, -d + c)
    for (let i = 0; i < 8; i++) colors.push(0.01, 0.017, 0.029, opacity)
  }
  for (let i = 0; i < 16; i++) {
    const next = i % 8 === 7 ? i - 7 : i + 1
    index.push(i, next, i + 8, next, next + 8, i + 8)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geo.setIndex(index)
  geo.translate(0, 0.00055, 0)
  const mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const shadows = new InstancedMesh(geo, mat, positions.length)
  positions.forEach(([x, z], i) => {
    const yaw = Math.PI + 0.026 * Math.sin(i * 2.4 + 0.4)
    k.model('notepad', x, 0.79, z, yaw)
    shadows.setMatrixAt(i, new Matrix4().makeRotationY(yaw).setPosition(x, 0.79, z))
  })
  k.scene.add(shadows)
}

function ruledPage() {
  // 3 pixels per millimetre. The first 297 mm hold the A4 face, followed
  // by a separate strip for the cut edges of the constituent sheets.
  const map = paint(630, 930, (g) => {
    g.scale(3, 3)
    g.fillStyle = '#fffefa'
    g.fillRect(0, 0, 210, 310)
    g.fillStyle = '#82acca'
    for (let y = 35; y < 291; y += 8) g.fillRect(10, y, 190, 0.34)
    g.fillStyle = '#d38873'
    g.fillRect(26, 34, 0.5, 255)
    g.fillStyle = '#375775'
    for (let i = 0; i < 5; i++) {
      const h = 8 - i * 0.94
      g.fillRect(10 + i * 2.4, 25 - h / 2, 1.65, h)
    }
    g.font = 'bold 4.1px Arial, sans-serif'
    g.fillText('Datum', 141, 28)
    g.fillRect(158, 28, 42, 0.42)
    g.fillStyle = '#89939c'
    for (let x = 1; x < 210; x += 3) g.fillRect(x, 14.5, 1.5, 0.39)
    g.fillStyle = '#b1bdc4'
    for (let i = 0; i < 10; i++) g.fillRect(0, 299 + i, 210, 0.28)

    // Short, static contact shadows beneath the binding, turned page and pen.
    const lip = g.createLinearGradient(0, 11, 0, 14)
    lip.addColorStop(0, '#17324599')
    lip.addColorStop(1, '#17324500')
    g.fillStyle = lip
    g.fillRect(0, 11, 210, 3)
    g.fillStyle = '#16253852'
    g.filter = 'blur(6px)'
    g.beginPath()
    g.moveTo(210, 255)
    g.lineTo(169, 297)
    g.lineTo(179, 266)
    g.fill()
    g.translate(101, 177.5)
    g.rotate(-0.34)
    g.filter = 'blur(9px)'
    g.fillRect(-66, -4, 134, 12)
    g.filter = 'blur(3px)'
    g.fillStyle = '#0c16299c'
    g.fillRect(-57, -3, 116, 9)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  return map
}

export function padFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'PadPage') {
    // The thin skin carries the contact print instead of interpolating
    // vertex occlusion across the large planar area under the pen.
    mat.vertexColors = false
    mat.map = ruledPage()
    mat.color.multiplyScalar(1.34)
  } else if (mat.name === 'PadBoard') mat.color.multiplyScalar(1.45)
  else {
    mat.customProgramCacheKey = () => 'office-pen'
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
         vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
         float strip = 1. - smoothstep(.015,.19,abs(R.y-.75));
         reflectedLight.indirectDiffuse += diffuseColor.rgb * .43;
         reflectedLight.indirectSpecular += vec3(.32,.43,.55) * strip * (.16+metalnessFactor);`
      )
    }
  }
}
