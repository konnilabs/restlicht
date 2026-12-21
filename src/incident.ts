import { Color, DataTexture, FloatType, RGBAFormat, Vector3, type Matrix4, type MeshStandardMaterial } from 'three'
import { blocked, type Lighting } from './light'

// A compact local first-order field for instanced geometry. Store ∂RGB/∂x,y,z and the
// switchable component in three vec4s after a vec4 with the centre. One row per visible instance, shared across
// all its draws. The geometry of the leased GLB always remains immutable.
export function lightGradients(items: { matrix: Matrix4 }[], lighting: Lighting) {
  const centre = new Vector3(),
    a = new Color(),
    b = new Color()
  const offset = new Vector3(),
    p = new Vector3()
  const data = new Float32Array(items.length * 16)
  for (const [i, item] of items.entries()) {
    centre.setFromMatrixPosition(item.matrix)
    centre.y = Math.max(0.6, centre.y - 0.18)
    const { x, y, z } = centre
    centre.toArray(data, i * 16)
    const base = lighting.sample(x, y, z).clone()
    const extra = lighting.extra.toArray()
    for (let axis = 0; axis < 3; axis++) {
      const radius = axis === 1 ? 0.35 : 0.65
      offset.setScalar(0).setComponent(axis, radius)
      for (const sign of [-1, 1]) {
        p.copy(centre).addScaledVector(offset, sign)
        const valid = p.y <= lighting.level.ceiling && !blocked(lighting.level.walls, x, z, p.x, p.z)
        const value = valid ? lighting.sample(p.x, p.y, p.z) : base
        const destination = sign === 1 ? b : a
        destination.copy(value)
      }
      b.sub(a).multiplyScalar(0.5 / radius)
      const at = i * 16 + 4 * (axis + 1)
      b.toArray(data, at)
      data[at + 3] = extra[axis]
    }
  }
  const map = new DataTexture(data, 4, items.length, RGBAFormat, FloatType)
  map.needsUpdate = true
  return map
}

export function shadeInstance(mat: MeshStandardMaterial, field: DataTexture, power: { value: number }) {
  const original = mat.onBeforeCompile
  const key = mat.customProgramCacheKey()
  mat.customProgramCacheKey = () => 'sampled/' + key
  mat.onBeforeCompile = (shader, renderer) => {
    original.call(mat, shader, renderer)
    shader.uniforms.irrPower = power
    shader.uniforms.irrField = { value: field }
    shader.vertexShader =
      `
      uniform highp sampler2D irrField;
      uniform float irrPower;
    ` +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      vec3 irrCentre = texelFetch(irrField,ivec2(0,gl_InstanceID),0).xyz;
      vec4 irrX = texelFetch(irrField,ivec2(1,gl_InstanceID),0);
      vec4 irrY = texelFetch(irrField,ivec2(2,gl_InstanceID),0);
      vec4 irrZ = texelFetch(irrField,ivec2(3,gl_InstanceID),0);
      vec3 irrOffset = (instanceMatrix * vec4(position,1.)).xyz - irrCentre;
      vec3 slopeRGB = mat3(irrX.xyz,irrY.xyz,irrZ.xyz) * irrOffset;
      vec3 deltaRGB = clamp(slopeRGB, -.64*vColor.rgb, .80*vColor.rgb);
      vColor.rgb += deltaRGB + irrPower * vec3(irrX.w,irrY.w,irrZ.w);
    `
      )
  }
}
