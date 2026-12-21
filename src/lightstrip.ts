import { hallLensY, shortRatio, stripHalfLength } from './classicLamps'
import type { MeshStandardMaterial } from 'three'
import type { Kit } from './kit'
import { reflectStrips } from './panorama'
import { paint } from './textures'

export { hallLensY, shortRatio }

// Keep the cover luminous across its full length. The diffuser loses
// brightness only where it turns into the channel and under the end caps.
export function lightstripFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'StripDiffuser') {
    mat.color.multiplyScalar(0.47)
    mat.customProgramCacheKey = () => 'strip-opal'
    mat.onBeforeCompile = (shader) => {
      const varying = 'varying vec3 vLens;\n'
      shader.vertexShader = varying + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vLens = position;'
      )
      shader.fragmentShader = varying + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float lip = smoothstep(.042,.069,abs(vLens.z)) + .7 * smoothstep(.004,.027,vLens.y);
         float cap = smoothstep(1.34,1.455,abs(vLens.x));
         totalEmissiveRadiance *= (1. - .31 * lip) * (1. - .45 * cap);`
      )
    }
    return
  }
  // Soft light from the cover on the lower flanges and the window-facing ends.
  mat.color.multiplyScalar(mat.name === 'StripClip' ? 0.36 : 0.52)
  mat.customProgramCacheKey = () => 'strip-metal'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.28 + .36 * max(0., -n.y));
       reflectedLight.indirectSpecular += vColor.rgb * metalnessFactor * (
         vec3(.16,.23,.33) * abs(n.z) + vec3(.67,.47,.29) * max(0.,n.x));`
    )
  }
}

export function hallLights(k: Kit, long: number[][], short: number[][]) {
  // The lens underside stays at its original height. Each shoe meets the
  // beam 91.5 mm above it. The four short spans scale on the rail axis only.
  const y = hallLensY, ratio = shortRatio
  for (const [x, z] of long) k.model('lightstrip', x, y, z)
  for (const [x, z] of short) k.model('lightstrip', x, y, z, 0, '', [ratio, 1, 1])

  // The luminous part occupies 448 of the 512 texels. Match the projected
  // length and width of the opal lens, leaving room for a soft halo.
  const reflection = paint(512, 96, (g) => {
    g.fillStyle = '#cee8ff'
    g.filter = 'blur(10px)'
    g.fillRect(32, 38, 448, 20)
    g.filter = 'blur(2px)'
    g.fillRect(32, 39, 448, 18)
  })
  const width = 2 * stripHalfLength * 512 / 448
  reflectStrips(k, long, k.level.width, y, width, 0.68, reflection, 0.067)
  reflectStrips(k, short, k.level.width, y, width * ratio, 0.68, reflection, 0.067)
}
