import type { MeshStandardMaterial } from 'three'

// The glazed wall is seen from a different height on each panel. Reuse its
// solar direction and bay spacing without baking the eight columns separately.
export function pillarFinish(mat: MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'pillar-daylight'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vPillar;\n'
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vPillar = (instanceMatrix * vec4(position, 1.)).xyz;`
    )
    shader.fragmentShader = varying + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 n = inverseTransformDirection(normal, viewMatrix);
       float run = 30. - vPillar.x;
       vec2 pane = vPillar.yz + run * vec2(.345, -.65);
       vec2 blur = vec2(.02 + .009 * run) + fwidth(pane) * .65;
       float bay = abs(mod(pane.y - 10. + 1.4, 2.8) - 1.4);
       float sun = smoothstep(.096 - blur.y, .096 + blur.y, bay)
                 * smoothstep(.064 - blur.x, .064 + blur.x, abs(pane.x - 3.68))
                 * smoothstep(10.1 - blur.y, 10.1 + blur.y, pane.y)
                 * (1. - smoothstep(6.89 - blur.x, 6.89 + blur.x, pane.x));
       // Directional light is filtered by the mullions. A cooler fill comes
       // from the suspended strips, fading into the soffit around the head.
       float face = clamp(dot(n, vec3(1., .345, -.65)), 0., 1.);
       vec3 aisle = normalize(vec3(20.8 - vPillar.x, 6.48 - vPillar.y, 3.2));
       float fill = max(0., dot(n, aisle));
       float contact = 1. - .43 * smoothstep(6.78, 7.25, vPillar.y);
       reflectedLight.directDiffuse *= .08 + .92 * sun;
       reflectedLight.directSpecular *= .08 + .92 * sun;
       reflectedLight.indirectDiffuse *= .48 + .19 * n.x;
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (
         vec3(.46,.51,.58) * fill * fill + vec3(.14,.155,.18) * (.79 + n.z * .37)
         + vec3(1.17,.63,.28) * sun * face);
       reflectedLight.indirectDiffuse *= contact * (.66 + .34 * smoothstep(.0, .6, vPillar.y));
       // Broad vertical highlights in the satin steel. The narrow glints
       // disappear below a pixel, avoiding shimmer when walking past.
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float glass = smoothstep(.16, .86, ray.x);
       float strip = abs(dot(ray.xz, vec2(.65, .76)));
       float roll = exp2(-25. * strip * strip);
       float grain = .04 * (sin(vPillar.y * 957.) + sin(vPillar.y * 1648.))
         * (1. - smoothstep(.001, .003, fwidth(vPillar.y)));
       reflectedLight.indirectSpecular += vColor.rgb * metalnessFactor * (
         vec3(.016,.023,.04) + glass * vec3(.47,.32,.18) + .13 * max(0.,ray.y)
         + vec3(.37,.45,.54) * roll + grain);`
    )
  }
}
