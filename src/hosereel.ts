import { ClampToEdgeWrapping, Mesh, MeshBasicMaterial, PlaneGeometry, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

// The rear flange is about 95 mm off the wall. Project its shadow away from
// the nearby cage light and soften the edges to account for the tube length.
export function hoseShadow() {
  const size = 1.38
  const map = paint(256, 256, (g) => {
    g.scale(256 / size, 256 / size)
    g.translate(0.48, 0.56)
    const projection = 0.095 / (0.34 - 0.095)
    const x = projection,
      y = 0.29 * projection,
      r = 0.34 * (1 + projection)
    const shade = g.createRadialGradient(x, y, r * 0.6, x, y, r * 1.36)
    shade.addColorStop(0, 'rgba(0,0,0,.64)')
    shade.addColorStop(0.5, 'rgba(0,0,0,.38)')
    shade.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = shade
    g.fillRect(-0.48, -0.56, size, size)
    // Narrower contact at the two support rails and the nozzle bracket.
    g.fillStyle = 'rgba(0,0,0,.73)'
    g.filter = 'blur(3px)'
    for (const sign of [-1, 1]) g.fillRect(-0.261, sign * 0.231 - 0.03, 0.56, 0.082)
    g.fillRect(0.405, -0.152, 0.151, 0.326)
  })
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  const geometry = new PlaneGeometry(size, size).translate(0.21, -0.13, 0.001)
  return new Mesh(geometry, new MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
}

// The adjacent cage lamp is 1 m to the left of the hub. Its diffuse light
// already tints the instance, while these local highlights follow the viewer.
export function hoseFinish(mat: MeshStandardMaterial) {
  mat.customProgramCacheKey = () => 'hosereel-cage'
  mat.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 vCage;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       vCage = mat3(viewMatrix) * (vec3(-1., .29, .34) - position);`
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
       vec3 incident = normalize(vCage);
       float facing = max(0., dot(incident, normal));
       vec3 halfway = normalize(incident + normalize(vViewPosition));
       float glint = pow(max(0., dot(normal, halfway)), mix(88., 10., roughnessFactor));
       float falloff = 1. / (.4 + dot(vCage, vCage));
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float reflection = smoothstep(.5,.85,abs(ray.y)) * metalnessFactor;
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.10 + .88 * facing * falloff);
       reflectedLight.indirectSpecular += vec3(.16,.18,.2) * reflection
                     + vec3(1.,.54,.21) * (glint * facing * falloff * (.13 + 2.7 * metalnessFactor));`
      )
  }
}
