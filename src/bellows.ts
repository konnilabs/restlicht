import type { MeshStandardMaterial } from 'three'

export function bellowsFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'BellowsIron') mat.color.multiplyScalar(1.45)
  if (mat.name !== 'BellowsSteel') return
  // Six crowns at 48 mm pitch, centred halfway between the valleys.
  // Fade subpixel ridges into the brushed finish as the camera recedes.
  mat.customProgramCacheKey = () => 'bellows-steel'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying float vBellowsZ;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vBellowsZ = position.z;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
       float distanceToCrown = abs(fract(vBellowsZ / .048) - .5) * .048;
       float resolved = 1. - smoothstep(.005, .020, fwidth(vBellowsZ));
       float folded = 1. - smoothstep(.141, .146, abs(vBellowsZ));
       float crown = (1. - smoothstep(.004, .017, distanceToCrown)) * resolved * folded;
       roughnessFactor = mix(roughnessFactor, .27, crown);
       diffuseColor.rgb *= 1. - .16 * (folded * resolved - crown);`
    ).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float bounce = smoothstep(.42, .95, -ray.y);
       reflectedLight.indirectSpecular += vColor.rgb * (.025 + .13 * bounce) * crown;`
    )
  }
}
