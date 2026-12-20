import * as T from 'three'
import type { Kit } from './kit'

// Restrict the distant image to the glass. It is drawn at the far plane,
// behind real meshes even when their centres lie outside the building.
const vertexShader = `
  varying vec3 pane;
  void main() {
    pane = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(pane, 1.);
    gl_Position.z = gl_Position.w;
  }
`

// A fixed cylinder, not a camera-centred skybox. The ray is unit length
// in the horizontal plane so its vertical component retains the pitch.
export const projection = `
  varying vec3 pane;
  uniform vec3 origin;
  uniform float radius;
  uniform sampler2D panorama;
  vec3 cylinder(vec3 ray) {
    vec3 eye = cameraPosition - origin;
    float b = dot(eye.xz, ray.xz);
    return eye + ray * (sqrt(b*b + radius*radius - dot(eye.xz, eye.xz)) - b);
  }
`

export function windowView(k: Kit, name: string, origin: T.Vector3, width: number, radius: number,
  panorama: T.Texture, fragmentShader: string) {
  const mat = new T.ShaderMaterial({
    uniforms: { panorama: { value: panorama }, origin: { value: origin }, radius: { value: radius } },
    vertexShader, fragmentShader: projection + fragmentShader, depthWrite: false,
  })
  const pane = new T.Mesh(new T.PlaneGeometry(width, k.level.ceiling), mat)
  pane.name = name
  pane.position.set(origin.x, k.level.ceiling / 2, origin.z)
  pane.rotation.y = origin.x === 0 ? Math.PI / 2 : -Math.PI / 2
  pane.renderOrder = 1
  k.scene.add(pane)
  return mat.uniforms
}

// A faint virtual image of the ceiling strips. Reflect their positions
// across the glass so the perspective follows the eye without another pass.
export function reflectStrips(k: Kit, positions: number[][], wall: number, height: number,
  width: number, depth: number, map: T.Texture, opacity: number) {
  const mat = new T.MeshBasicMaterial({
    map, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false,
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(width, depth).rotateX(Math.PI / 2), mat, positions.length)
  mesh.name = 'strip-reflections'
  positions.forEach(([x, z], i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(2 * wall - x, height, z)))
  k.scene.add(mesh)
}
