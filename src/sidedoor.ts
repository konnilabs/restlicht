import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type MeshStandardMaterial,
} from 'three'
import type { Kit } from './kit'

export function serviceDoors(k: Kit) {
  // The trim sits on the plaster face. The 16 mm skirting runs into the rebate
  // on the back of each leg. All four casts share one set of vertex gradients.
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const vertex = (x: number, y: number, z: number, a: number) => {
    positions.push(x, y, z)
    colors.push(0.005, 0.008, 0.014, a)
  }
  for (const [r, a] of [[0, 0.69], [0.015, 0.31], [0.075, 0]]) {
    const w = 0.603 + r,
      h = 2.268 + r
    vertex(-w, 0.14, 0.001, a)
    vertex(-w, h, 0.001, a)
    vertex(w, h, 0.001, a)
    vertex(w, 0.14, 0.001, a)
    vertex(w, 0.001, 0.016, a)
    vertex(w, 0.001, 0.049 + r, a)
    vertex(-w, 0.001, 0.049 + r, a)
    vertex(-w, 0.001, 0.016, a)
  }
  for (const start of [0, 4, 8, 12]) {
    for (let i = start; i < start + 3; i++) indices.push(i, i + 1, i + 8, i + 8, i + 1, i + 9)
  }
  indices.push(4, 7, 5, 5, 7, 6)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geo.setIndex(indices)
  const shadow = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const doors = [1.32, 2.6, 16.9, 18.16],
    wallZ = 12.9
  const casts = new InstancedMesh(geo, shadow, doors.length)
  doors.forEach((x, i) => {
    k.model('sidedoor', x, 0, wallZ, Math.PI)
    casts.setMatrixAt(i, new Matrix4().makeRotationY(Math.PI).setPosition(x, 0, wallZ))
  })
  k.scene.add(casts)
}

// Project each handle onto the enamel using the nearest ceiling panel.
// The grille and rosettes sit almost flush and cast shorter contact shadows.
const enamel = `
  vec2 rel = vDoorFace - vec2(-.47,1.04);
  vec2 center = rel - .066 * vec2(vDoorLight.x,-vDoorLight.y) / -vDoorLight.z;
  center.x -= clamp(center.x, .0, .138);
  float handle = 1. - smoothstep(.001,.045,length(center));
  float roses = 1. - smoothstep(.026,.046,length(vec2(rel.x,abs(rel.y+.036)-.036)));
  vec2 edge = abs(vDoorFace-vec2(0.,1.736)) - vec2(.236,.104);
  float rim = 1. - smoothstep(-.003,.014,max(edge.x,edge.y));
  float ao = max(max(handle * .37,roses * .39),rim * .42);
  vec2 grain = floor(vDoorFace * 740.);
  vec3 seed = fract(grain.xyx * vec3(.1031,.1057,.0973));
  seed += dot(seed,seed.yzx + 33.33);
  float stipple = fract((seed.x + seed.y) * seed.z) - .5;
  float fade = 1. - smoothstep(.0008,.0038,length(fwidth(vDoorFace)));
  diffuseColor.rgb *= (1. - ao) * (1. + stipple * fade * .16);
`

const steel = `
  vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  float ceiling = smoothstep(.41,.78,R.y);
  float strip = 1. - smoothstep(.01,.21,abs(R.y-.62));
  reflectedLight.indirectSpecular += vec3(.14,.17,.2) * (ceiling + .72 * strip);
`

export function doorFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'SideDoorSeal') return
  mat.customProgramCacheKey = () => mat.name
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vDoorLight; varying vec2 vDoorFace;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec3 panel = instanceMatrix[3].x < 10. ? vec3(3.6,2.984,10.42) : vec3(18.,2.984,10.6);
       vDoorLight = panel - (instanceMatrix * vec4(position,1.)).xyz;
       vDoorFace = position.xy;`
    )
    shader.fragmentShader = varying + shader.fragmentShader
    if (mat.name === 'SideDoorPanel')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + enamel
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 N = inverseTransformDirection(normal,viewMatrix);
       float d2 = dot(vDoorLight,vDoorLight);
       float facing = max(0.,dot(N, vDoorLight) * inversesqrt(d2));
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (3.4 * facing / (1. + d2));
       ${mat.name === 'SideDoorSteel' ? steel : ''}`
    )
  }
}
