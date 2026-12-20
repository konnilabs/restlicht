import type { MeshStandardMaterial } from 'three'

// Both upward bends and wall crossings catch the amber light reflected by
// the floor. Use world normals so the highlight follows either installation.
export function sleeveFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'SleeveGrip') return
  mat.customProgramCacheKey = () => 'sleeve-metal'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float rim = smoothstep(.44, .9, abs(ray.x));
       vec3 bounce = vec3(1., .74, .78);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * bounce * (.2 - .05 * metalN.y);
       reflectedLight.indirectSpecular += vColor.rgb * bounce * metalnessFactor * rim * .22;`
    )
  }
}
