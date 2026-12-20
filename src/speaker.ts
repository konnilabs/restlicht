import type { MeshStandardMaterial } from 'three'

// Six transducers behind a perforated grille. Work in the tilted panel's
// local coordinates so the hole pattern follows every wall orientation.
export function speakerFinish(mat: MeshStandardMaterial) {
  const mesh = mat.name === 'SpeakerGrille'
  mat.customProgramCacheKey = () => mesh ? 'speaker-screen' : 'speaker-enamel'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vSpeaker;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vSpeaker = position;'
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      mesh
        ? `#include <lights_fragment_end>
           vec2 p = vec2(vSpeaker.x + .147, vSpeaker.y * 1.00778);
           float faceZ = vSpeaker.z - .125 * vSpeaker.y;
           float screen = (vSpeaker.x < .61 && abs(faceZ - .171) < .0003) ? 1. : 0.;
           vec2 grid = p / vec2(.007, .00606);
           float footprint = max(.001, length(fwidth(grid)));
           grid.x += .5 * mod(floor(grid.y), 2.);
           float r = length(fract(grid) - .5);
           float hole = 1. - smoothstep(.355-.36*footprint, .355+.36*footprint, r);
           // Fade to average open area before the staggered holes alias.
           hole = mix(hole, .396, smoothstep(.33, .85, footprint));
           vec2 driver = vec2(mod(p.x, .246) - .123, p.y);
           float radius = length(driver);
           float aa = min(.016, .5 * fwidth(radius));
           float cone = 1. - smoothstep(.099-aa, .103+aa, radius);
           float dome = 1. - smoothstep(.025-aa, .028+aa, radius);
           float surround = 1. - smoothstep(.003-aa, .008+aa, abs(radius - .089));
           float recess = mix(.84, .48 + 1.4*radius - .8*driver.y, cone)
                         - .22*surround + (.13 + 4.*driver.y)*dome;
           float coverage = mix(.36, recess * (1. - .86 * hole), screen);
           reflectedLight.directDiffuse *= coverage;
           reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse + diffuseColor.rgb * .63) * coverage;
           reflectedLight.directSpecular *= coverage;
           reflectedLight.indirectSpecular *= coverage;`
        : `#include <lights_fragment_end>
           vec3 panelNormal = inverseTransformDirection(normal, viewMatrix);
           float floorBounce = .19 - .06 * panelNormal.y;
           reflectedLight.indirectDiffuse += diffuseColor.rgb * floorBounce;`
    )
  }
}
