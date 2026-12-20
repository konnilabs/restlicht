import { InstancedBufferAttribute, Matrix4, Vector3, type InstancedMesh } from 'three'
import type { Kit } from './kit'
import type { Lighting } from './light'

// Coordinates of the four seats in traverse.glb relative to its ceiling pivot.
const seats = [-0.875, -0.505, 0.505, 0.875]

export function hangTraverses(k: Kit) {
  const x = 20.125
  for (let i = 0; i < 9; i++) k.model('traverse', x, k.level.ceiling, 14.32 + i * 2.05)
  return { centers: seats.map((dx) => x + dx), height: k.level.ceiling - 0.29 }
}

// One end of a support can catch amber light while the other faces the blue shaft.
// Bake the difference once, retaining the centre tint and the model's contact AO.
export function traverseFinish(mesh: InstancedMesh, lights: Lighting) {
  const mat = mesh.material
  if (Array.isArray(mat) || mat.name === 'TraverseGrip') return
  const tilt = new InstancedBufferAttribute(new Float32Array(3 * mesh.count), 3)
  const transform = new Matrix4()
  const center = new Vector3()
  const slope = (a: number, b: number) => (0.72 * (b - a)) / (a + b + 0.18)
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, transform)
    const { x, y, z } = center.setFromMatrixPosition(transform)
    const left = lights.sample(x - 1.2, y - 0.43, z).clone()
    const right = lights.sample(x + 1.2, y - 0.43, z)
    tilt.setXYZ(i, slope(left.r, right.r), slope(left.g, right.g), slope(left.b, right.b))
  }
  mesh.geometry.setAttribute('lightSlope', tilt)
  mat.customProgramCacheKey = () => 'traverse-steel'
  mat.onBeforeCompile = (shader) => {
    // The recess behind the two slotted webs receives only bounced light.
    shader.vertexShader =
      'attribute vec3 lightSlope;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
       vColor.rgb *= 1. + position.x * lightSlope;
       if (position.y < -.449 && position.y > -.498 && abs(position.z) < .046) vColor.rgb *= .25;`
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec3 metalN = inverseTransformDirection(normal, viewMatrix);
       vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
       float rim = smoothstep(.59, .93, abs(ray.x) + .48 * abs(ray.z));
       reflectedLight.indirectDiffuse += diffuseColor.rgb * (.185 + .035 * metalN.y);
       reflectedLight.indirectSpecular += vColor.rgb * metalnessFactor * rim * .35;`
    )
  }
}
