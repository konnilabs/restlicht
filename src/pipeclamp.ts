import type { MeshStandardMaterial } from 'three'

// Light the zinc parts from the same warm or cool sample as each wall plate.
// Shading the two rolled shoulders costs no extra triangles on the 198 bands.
export function clampFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'ClampGrip') return
  const band = mat.name === 'ClampBand'
  if (band) mat.color.multiplyScalar(0.76)
  mat.customProgramCacheKey = () => (band ? 'clamp-band' : 'clamp-bolt')
  mat.onBeforeCompile = (shader) => {
    if (band) {
      const varying = 'varying vec3 vClamp; varying vec3 vPipeAxis;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
         vClamp = position;
         vPipeAxis = mat3(viewMatrix) * instanceMatrix[0].xyz;`
        )
      shader.fragmentShader =
        varying +
        shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
         float shoulder = abs(vClamp.x) - .021;
         float relief = max(0., 1. - abs(shoulder) / .004);
         relief *= 1. - smoothstep(.003,.011, fwidth(shoulder));
         relief *= (1. - smoothstep(.066,.084, abs(vClamp.y))) * step(.06,vClamp.z);
         normal = normalize(normal + vPipeAxis * (.65 * relief * sign(vClamp.x) * (shoulder / .002)));
         float bolt = length(vec2(vClamp.x, abs(vClamp.y) - .101));
         diffuseColor.rgb *= (.48 + .52 * smoothstep(.013, .018, bolt)) * (1. - .38 * relief);`
        )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float edge = smoothstep(.49, .85, ray.y);
       reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.,.79,.86) * (.17 + .14 * metalN.y);
       reflectedLight.indirectSpecular += vColor.rgb * vec3(1.,.74,.81) * metalnessFactor * edge * .24;`
    )
  }
}
