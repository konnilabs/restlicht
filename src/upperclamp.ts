import type { MeshStandardMaterial } from 'three'

// Both pressed straps share the same 58 mm strip width, irrespective of bore.
export function upperclampFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'UpperGrip') return
  const strap = mat.name === 'UpperBand'
  mat.customProgramCacheKey = () => strap ? 'upper-band' : 'upper-zinc'
  mat.onBeforeCompile = (shader) => {
    if (strap) {
      const varying = 'varying vec3 vStrap; varying vec3 vAlongPipe;\n'
      shader.vertexShader = varying + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vStrap = position;
         vAlongPipe = mat3(viewMatrix) * instanceMatrix[0].xyz;`
      )
      shader.fragmentShader = varying + shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         float shoulder = abs(vStrap.x) - .020;
         float relief = max(0., 1. - abs(shoulder) / .004);
         relief *= 1. - smoothstep(.003,.010,fwidth(shoulder));
         relief *= smoothstep(.014,.028,abs(vStrap.z - .132)) * step(.025,vStrap.z);
         normal = normalize(normal + vAlongPipe * (.58 * relief * sign(vStrap.x) * shoulder / .002));
         diffuseColor.rgb *= 1. - .32 * relief;`
      )
    }
    // Warm bounce from the caged wall lamp below the steel. The precomputed
    // vertex contact colours keep the reflections out of the ear gaps.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 reflection = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float glint = smoothstep(.62, .97, -reflection.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.,.8,.66) * (.19 - .10 * metalN.y);
       reflectedLight.indirectSpecular += vColor.rgb * vec3(1.,.72,.47) * metalnessFactor * glint * .46;`
    )
  }
}
