import type { MeshStandardMaterial } from 'three'

// Two instanced surfaces. Keep the amber signal steady and shade the light
// caught by the cast rims locally, without adding any lights to the scene.
export function beaconFinish(mat: MeshStandardMaterial) {
  const lens = mat.name === 'BeaconLens'
  if (lens) {
    mat.emissive.set(0xff7716)
    mat.emissiveIntensity = 1.8
  }
  mat.customProgramCacheKey = () => lens ? 'beacon-prisms' : 'beacon-casting'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vMarker;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vMarker = position;'
    )
    if (lens) {
      shader.fragmentShader = varying + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float height = vMarker.y - 1.89;
         // Fade the horizontal optical ribs to their average below pixel size.
         float rings = cos(314.159265 * height) * (1. - smoothstep(.003,.011,fwidth(height)));
         float core = 1. - smoothstep(.003,.062,abs(height));
         float side = max(0.,dot(normal,normalize(vViewPosition)));
         totalEmissiveRadiance *= (.54 + .46 * side) * (.47 + .93 * core + .4 * rings);
         totalEmissiveRadiance += vec3(.68,.27,.055) * core * pow(side,7.);`
      )
      return
    }
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float h = vMarker.y;
       float r = length(vMarker.xz);
       float guard = step(1.824,h) * step(h,1.955) * step(r,.146);
       float seal = step(abs(h-1.89),.079) * step(.147,r);
       float service = step(1.993,h) * (1.-smoothstep(.001,.002+fwidth(r),abs(r-.049)));
       float inlay = max(service,max(guard,seal));
       float band = abs(abs(h-1.355)-.057);
       float aa = max(.001,fwidth(h));
       float stripe = 1. - smoothstep(.021-aa, .021+aa, band);
       diffuseColor.rgb *= mix(vec3(1.),vec3(1.24,.57,.13),stripe);
       diffuseColor.rgb *= mix(1.,.32,step(1.726,h)) * (1. - .91 * inlay);`
    ).replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float sky = smoothstep(-.16,.33,ray.y);
       vec3 rim = mix(vec3(.085,.12,.19),vec3(.69,.33,.10),smoothstep(.2,.8,ray.x-.65*ray.z));
       reflectedLight.indirectSpecular += vColor.rgb * (.13 + .58 * sky) * rim * (1. - .93 * inlay);
       float spill = 1. - smoothstep(.048,.151,abs(h-1.89));
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (vec3(.35,.38,.43)+vec3(1.12,.32,.05)*spill);`
    )
  }
}
