import { ClampToEdgeWrapping, Float32BufferAttribute, Mesh, MeshBasicMaterial, RingGeometry } from 'three'
import type { MeshStandardMaterial } from 'three'
import type { Kit } from './kit'
import { paint } from './textures'

export function wallClock(k: Kit) {
  // The copy-room lintel projects 6.5 mm beyond the plaster.
  const x = 9,
    y = 2.69,
    z = 13.1065
  k.model('wallclock', x, y, z)
  // Soft contact behind the rim. The opening is concealed by the back plate.
  const segments = 32
  const ring = new RingGeometry(0.15, 0.254, segments, 4)
  const colors: number[] = []
  for (const alpha of [0.83, 0.67, 0.33, 0.065, 0])
    for (let i = 0; i <= segments; i++) colors.push(0.009, 0.012, 0.018, alpha)
  ring.setAttribute('color', new Float32BufferAttribute(colors, 4))
  const shadow = new Mesh(ring, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  shadow.position.set(x, y - 0.008, z + 0.001)
  k.scene.add(shadow)
}

function clockPrint() {
  const size = 512
  const map = paint(size, size, (g) => {
    // All coordinates are millimetres on the 356 mm face. The raised
    // five-minute batons, hands and collar are part of the Blender model.
    g.translate(size / 2, size / 2)
    g.scale(size / 356, size / 356)
    const paper = g.createRadialGradient(0, 0, 0, 0, 0, 178)
    paper.addColorStop(0, '#fffefa')
    paper.addColorStop(0.86, '#fdfbf4')
    paper.addColorStop(0.95, '#e2ded1')
    paper.addColorStop(1, '#92938f')
    g.fillStyle = paper
    g.fillRect(-178, -178, 356, 356)
    g.fillStyle = '#17232e'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 35px Arial, sans-serif'
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30
      if (i % 5 === 0) {
        g.fillText(String(i / 5 || 12), 119 * Math.sin(a), 1 - 119 * Math.cos(a))
      } else {
        g.save()
        g.rotate(a)
        g.fillRect(-1.65, -170, 3.3, 10)
        g.restore()
      }
    }
    g.font = 'bold 10px Arial, sans-serif'
    g.fillText('Q U A R Z', 0, 65)
    // The arms are fixed at 21:17. Their soft shadows are drawn just once.
    for (const [turn, length, width, offset] of [
      [17 / 60, 155, 12, 4],
      [(9 + 17 / 60) / 12, 106, 20, 2],
    ]) {
      g.save()
      g.translate(0, offset)
      g.rotate(turn * Math.PI * 2)
      g.filter = 'blur(3px)'
      g.fillStyle = 'rgba(24,33,38,.36)'
      g.fillRect(-width / 2, -length, width, length + 28)
      g.restore()
    }
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  return map
}

/** Cool overhead light on the copy-room clock, linked to the corridor sensor. */
export function clockFinish(mat: MeshStandardMaterial, power: { value: number }) {
  if (mat.name === 'ClockDial') {
    // Smooth printed shadows replace the low-resolution rim occlusion here.
    mat.vertexColors = false
    mat.map = clockPrint()
  }
  const metal = mat.name === 'ClockCase'
  mat.customProgramCacheKey = () => 'office-clock-' + metal
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPower = power
    shader.fragmentShader = 'uniform float uPower;\n' + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 N = inverseTransformDirection(normal, viewMatrix);
       float facing = max(0., dot(N, vec3(0.,.19,.982)));
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.26 + 1.17 * facing * uPower);
       ${metal ? `vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float strip = 1. - smoothstep(.02,.23,abs(R.y-.36));
       float ceiling = smoothstep(.44,.9,R.y);
       reflectedLight.indirectSpecular += vec3(.21,.26,.30) * (.23 + .77*uPower) * (strip + .52*ceiling);` : ''}`
    )
  }
}
