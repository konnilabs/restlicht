import type { MeshStandardMaterial } from 'three'
import type { Kit } from './kit'

/** Mount the paired screen on the far edge of the double desk. */
export function deskPartition(k: Kit, x: number, z: number) {
  // Keep the original backing and woven fabric in the room's baked light.
  k.box(x, 0.69, z + 0.53, 3.47, 1.37, 0.072, 0x414e5a)
  k.plane(x, 0.76, z + 0.57, 3.4, 1.16, 0, 0, 0x537485, 'fabric', 0.8)
  k.model('partition', x, 0, z + 0.53)
}

/** Broad overhead strip reflected by the rolled edges of the anodised profiles. */
export function partitionFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'PartitionGrip') return
  mat.customProgramCacheKey = () => 'partition-strip'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float strip = smoothstep(.44, .85, ray.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.31 + .15 * metalN.y);
       reflectedLight.indirectSpecular += vec3(.08,.11,.14) * strip;`
    )
  }
}
