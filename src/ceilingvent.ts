import type { MeshStandardMaterial } from 'three'

// Carry the colour of the nearest light panels onto the exposed enamel.
// The central screen is too fine to model. Filter the perforations to their
// mean coverage at a distance, including at a grazing angle.
export function ceilingventFinish(mat: MeshStandardMaterial) {
  const frame = mat.name === 'ReturnEnamel'
  mat.customProgramCacheKey = () => frame ? 'return-enamel' : 'return-plenum'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vReturn;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vReturn = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      frame
        ? `#include <lights_fragment_end>
           // Five folded vanes with a 38 mm pitch. Their leading edges
           // catch more of the room bounce than the recessed returns.
           float radius = max(abs(vReturn.x),abs(vReturn.z));
           float pitch = (.257 - radius) / .038;
           float fold = 1. - smoothstep(.18,.79,fract(pitch));
           float rim = mix(fold, .6, smoothstep(.15,.55,fwidth(pitch)));
           float bounce = radius > .073 && radius < .258 ? .04 + .23 * rim : .2;
           reflectedLight.indirectDiffuse += diffuseColor.rgb * bounce;`
        : `#include <lights_fragment_end>
           vec2 grid = vReturn.xz / .009;
           float footprint = max(.001, length(fwidth(grid)));
           float hole = length(fract(grid + .5) - .5);
           float metal = smoothstep(.30 - .35 * footprint, .30 + .35 * footprint, hole);
           metal = mix(metal, .72, smoothstep(.35, .9, footprint));
           float screen = vReturn.y < -.075 ? 2.4 * metal : .12;
           reflectedLight.indirectDiffuse += diffuseColor.rgb * screen;`
    )
  }
}
