import type { MeshStandardMaterial } from 'three'

// The bulb stays off. The rolled edge and the link pins pick up a soft
// ceiling reflection tinted by the same light sample as the work surface.
export function tasklampFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'TasklampIvory') return
  mat.color.multiplyScalar(mat.name === 'TasklampSteel' ? 1.35 : 1.82)
  mat.customProgramCacheKey = () => 'tasklamp-reflection'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float panel = smoothstep(.35, .76, ray.y);
       float strip = 1. - smoothstep(.015, .11, abs(ray.y - .54));
       reflectedLight.indirectSpecular += vColor.rgb * (.08 + .36 * metalnessFactor)
                                        * (.60 * panel + .90 * strip);`
    )
  }
}
