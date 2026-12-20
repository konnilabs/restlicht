import {
  Float32BufferAttribute,
  InstancedMesh,
  type Matrix4,
  MeshBasicMaterial,
  RingGeometry,
  type MeshStandardMaterial,
} from 'three'
import type { Kit } from './kit'

export function mugs(k: Kit, positions: [number, number][]) {
  positions.forEach(([x, z], i) => {
    // All handles stay on the side away from the mouse. Leave the room's
    // random sequence untouched so the same desks retain their notepads.
    const yaw = Math.PI + 0.48 * Math.sin(i * 2.35 + 0.7)
    k.model('mug', x, 0.79, z, yaw)
  })
}

export function mugShadows(items: { matrix: Matrix4 }[]) {
  // A soft contact directly below the foot, widening under the handle.
  const segments = 20
  const ring = new RingGeometry(0.026, 0.076, segments, 4)
  const p = ring.getAttribute('position')
  const colors: number[] = []
  const opacity = [0.85, 0.62, 0.22, 0.055, 0]
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / (segments + 1))
    const x = p.getX(i)
    const side = Math.max(0, x / Math.hypot(x, p.getY(i)))
    p.setX(i, x + row * 0.005 * side ** 4)
    colors.push(0.006, 0.014, 0.024, opacity[row])
  }
  ring.setAttribute('color', new Float32BufferAttribute(colors, 4))
  ring.rotateX(-Math.PI / 2).translate(0, 0.00055, 0)
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const shadows = new InstancedMesh(ring, material, items.length)
  items.forEach(({ matrix }, i) => shadows.setMatrixAt(i, matrix))
  return shadows
}

// Metres and linear RGB. The standalone artwork in art/marketing uses this
// same layout, before glaze colour, room lighting and camera exposure.
export const mugMark = {
  radius: 2,
  pitch: 0.005,
  halfWidth: 0.00168,
  halfHeight: 0.009,
  step: 0.0016,
  ink: [0.035, 0.112, 0.206],
} as const

const stamp = `
  // Integrate all five bars over the pixel footprint. At oblique angles
  // one pixel can cover several bars even when their height is resolved.
  vec2 pixel = max(fwidth(vCup.xy), vec2(.0001));
  float mark = 0.;
  for (int i = -${mugMark.radius}; i <= ${mugMark.radius}; ++i) {
    float bar = float(i);
    vec2 p = vCup.xy - vec2(bar * ${mugMark.pitch}, .055);
    vec2 halfBar = vec2(${mugMark.halfWidth}, ${mugMark.halfHeight} - bar * ${mugMark.step});
    vec2 overlap = max(vec2(0.), min(p + .5*pixel, halfBar) - max(p - .5*pixel, -halfBar));
    mark += overlap.x * overlap.y;
  }
  mark = min(1., mark / (pixel.x * pixel.y)) * step(.03,vCup.z) * step(.04,length(vCup.xz));
  float aa = max(.0001,.55*length(pixel));
  vec3 cell = vCup * 1680.;
  vec3 seed = fract(floor(cell) * vec3(.1031,.1057,.0973));
  seed += dot(seed,seed.yzx + 33.33);
  float fleck = smoothstep(.76,.985,fract((seed.x + seed.y) * seed.z));
  float grain = fleck * (1.-smoothstep(.19,.46,length(fract(cell)-.5))) * (1.-smoothstep(.00022,.0007,aa));
  diffuseColor.rgb *= mix(vec3(1.),vec3(${mugMark.ink.join(',')}),mark) * (1. - .18*grain);
`

export function mugFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'MugFoot') {
    mat.color.multiplyScalar(1.75)
    return
  }
  const body = mat.name === 'MugGlaze'
  mat.customProgramCacheKey = () => 'office-ceramic-' + body
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vCup;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vCup = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader
    if (body) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + stamp
      )
      // The deep cavity receives less overhead light near the floor.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float hollow = smoothstep(.0001,.0015,.038+.052*vCup.y-length(vCup.xz));
         outgoingLight *= 1. - hollow * .56 * (1.-smoothstep(.025,.112,vCup.y));
         #include <opaque_fragment>`
      )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 N = inverseTransformDirection(normal,viewMatrix);
       vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float strip = 1. - smoothstep(.01,.15,abs(R.y-.55));
       float glass = smoothstep(.62,.95,-R.x) * (1.-smoothstep(.25,.68,abs(R.y)));
       float highlight = (1.-smoothstep(.015,.16,abs(R.x+.69))) * smoothstep(.1,.55,-R.z);
       float shade = .54 + .46*smoothstep(0.,.019,vCup.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.35 + .16*N.y);
       reflectedLight.indirectSpecular += vec3(.16,.22,.29) * (strip+.35*glass+.48*highlight);
       reflectedLight.indirectDiffuse *= shade;`
    )
  }
}
