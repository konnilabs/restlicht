import type { MeshStandardMaterial } from 'three'

// Keep the plenum in shadow. Only the exposed enamel and folded zinc
// catch warm light from below. Panel coordinates keep the dust in place
// on each instance, even when it faces a different direction.
export function grilleFinish(mat: MeshStandardMaterial) {
  if (mat.name === 'GrilleBack') return
  mat.customProgramCacheKey = () => 'grille-metal'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vPanel;\n'
    shader.vertexShader =
      varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPanel = position;')
    shader.fragmentShader =
      varying +
      shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           float dustNoise(vec2 p) {
             vec2 i = floor(p);
             vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
             return mix(mix(rand(i), rand(i + vec2(1.,0.)), f.x),
                        mix(rand(i + vec2(0.,1.)), rand(i + vec2(1.)), f.x), f.y);
           }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 sheet = vec2(vPanel.x + vPanel.z, vPanel.y - vPanel.z * .25);
           float grain = dustNoise(sheet * 240.);
           float detail = 1. - smoothstep(.001, .006, length(fwidth(sheet)));
           float streak = dustNoise(sheet * vec2(95., 11.));
           float sill = 1. - smoothstep(.008, .06, abs(vPanel.y + .2));
           float dust = .14 * grain * detail + (.11 + .32 * sill) * streak;
           diffuseColor.rgb *= 1. - dust * vec3(.79, .93, 1.);`
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
           vec3 metalN = inverseTransformDirection(normal, viewMatrix);
           vec3 bounce = vec3(1., .77, .63);
           reflectedLight.indirectDiffuse += diffuseColor.rgb * bounce * (.16 - metalN.y * .05);
           reflectedLight.indirectSpecular += vColor.rgb * bounce * metalnessFactor * .085;`
        )
  }
}
