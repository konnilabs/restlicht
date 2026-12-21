import {
  Color,
  DepthTexture,
  DoubleSide,
  Matrix4,
  MeshDepthMaterial,
  PerspectiveCamera,
  Vector3,
  WebGLRenderTarget,
  type Material,
  type Mesh,
  type Scene,
  type WebGLRenderer,
} from 'three'

/** One emitter in world metres. Intensity is relative to the baked direct component. */
export interface Emitter {
  x: number
  y: number
  z: number
  range: number
  color: Color
  /** Half width of a linear diffuser, metres along the world X axis. */
  stripHalf?: number
}

/** Relative surface parameters in [0,1] shared with the material catalogue. */
export interface Scattering {
  roughness: number
  metalness: number
  reflectance: number
}

// The same projection and visibility function runs on vertex-lit rooms and PBR props.
// Depth taps are in the emitter's frustum, never projected from the viewer.
const fragment = /* glsl */ `
varying vec3 rlPoint, rlNormal;
uniform sampler2D rlDepth;
uniform mat4 rlTransform;
uniform vec3 rlOrigin, rlTint, rlFinish;
uniform float rlGain, rlTexel, rlUltra, rlBeam, rlLength;

float rlCompare(vec2 uv, float limit) {
  return step(limit, texture2D(rlDepth, uv).x);
}
float rlShadow(vec3 uvz, float incidence, float distanceToLamp) {
  // A slope-aware normal offset also limits acne on near-horizontal receivers.
  float limit = uvz.z - (0.00022 + (1.-incidence)*rlTexel*0.68) / max(distanceToLamp * .32, .4);
  float span = (1.45 + rlUltra * 2.2) * rlTexel;
  float visible = rlCompare(uvz.xy, limit);
  // Fixed rotated disk avoids swimming noise when the viewer walks.
  vec2 stepDir = vec2(.85,.53);
  float taps = 5. + 8. * rlUltra;
  for (int j=1; j<=12; j++) {
    if (float(j) >= taps) break;
    vec2 delta = stepDir * (span * sqrt(float(j)/taps));
    visible += rlCompare(uvz.xy + delta,limit);
    stepDir = mat2(-.7374,.6755,-.6755,-.7374) * stepDir;
  }
  return visible / taps;
}
vec3 rlShade(vec3 lit, vec3 base, vec3 N) {
  if (rlGain <= 0.) return lit;
  vec4 clip = rlTransform*vec4(rlPoint,1.);
  if (clip.w <= 0.) return lit;
  vec3 proj = clip.xyz/clip.w;
  float cone = 1.-smoothstep(mix(.44,.16,rlBeam),.98,length(proj.xy));
  if (abs(proj.z)>=1. || cone<=0.) return lit;
  vec3 toSource=rlOrigin-rlPoint;
  float dist=max(.01,length(toSource));
  vec3 L=toSource/dist;
  float cosine=max(dot(N,L),0.);
  if (cosine <= .001) return lit;
  float weight=rlGain*cone;
  float reach=weight/(1.+dist*dist*.17);
  float visible=rlShadow(proj*.5+.5,cosine,dist);
  // Only attenuate the selected emitter's share. Bounced light remains present.
  float shade = (1.-rlBeam)*min(.69,reach*1.14)*sqrt(cosine)*(1.-visible);
  vec3 viewDir=normalize(cameraPosition-rlPoint);
  vec3 reflection=reflect(-viewDir,N);
  vec3 nearest = toSource;
  nearest.x -= clamp(toSource.x-reflection.x*dist,-rlLength,rlLength);
  float lobe=max(0.,dot(normalize(nearest),reflection));
  float rough = clamp(rlFinish.x,.06,1.);
  float fresnel = pow(1.-clamp(dot(viewDir,N),0.,1.),4.);
  vec3 spec = mix(vec3(.12+fresnel),base+.15,rlFinish.y);
  float highlight = pow(lobe, mix(240.,5.,sqrt(rough))) * rlFinish.z;
  vec3 key = rlTint * visible * reach;
  vec3 surface = lit * (1.-shade) + key*(base*cosine*mix(.17,4.6,rlBeam) + spec*highlight*1.65);
  if(rlUltra>.5) {
    // A short, shadow-tested path integral confined to this cone.
    float haze = 0.;
    for(int j=0;j<6;j++){
      vec3 p=mix(rlPoint,cameraPosition,(float(j)+.5)/6.);
      vec4 c=rlTransform*vec4(p,1.);
      if(c.w <= 0.) continue;
      vec3 q=c.xyz/c.w;
      if(abs(q.z)>=1. || length(q.xy)>=1.) continue;
      haze += (1.-smoothstep(.05,.97,length(q.xy))) * rlCompare(.5+.5*q.xy,.5+.5*q.z)/(1.+dot(p-rlOrigin,p-rlOrigin));
    }
    surface += rlTint*haze*min(length(cameraPosition-rlPoint),6.)*.002*rlGain;
  }
  return surface;
}
`

/** One local shadow map shared by static emitters and an optional moving inspection light.
 * Bind before first render. Give each scene its own instance, and dispose on scene exit.
 * Static depths are reused until caster visibility, emitter or resolution changes.
 */
export class LocalIllumination {
  private camera = new PerspectiveCamera()
  private override = new MeshDepthMaterial({ side: DoubleSide })
  private target?: WebGLRenderTarget
  private cachedScene?: Scene
  private previous = new Matrix4()
  private revision = -1
  private readonly origin = new Vector3()
  private readonly uniforms = {
    rlDepth: { value: null as DepthTexture | null },
    rlTransform: { value: new Matrix4() },
    rlOrigin: { value: this.origin },
    rlTint: { value: new Color() },
    rlGain: { value: 0 },
    rlLength: { value: 0 },
    rlTexel: { value: 0 },
    rlUltra: { value: 0 },
    rlBeam: { value: 0 },
  }
  private version = 0
  private oldGain = 0

  /** Incremented after lighting changes. Can invalidate a cached planar reflection. */
  get generation() {
    return this.version
  }

  /** Add a receiver while preserving existing Three shader customisations. */
  bind(material: Material, finish: Scattering, pbr = false) {
    const previous = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => 'aurora-v1/' + (pbr ? 'pbr/' : 'basic/') + key
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms, {
        rlFinish: { value: new Vector3(finish.roughness, finish.metalness, finish.reflectance) },
      })
      shader.vertexShader =
        'varying vec3 rlPoint,rlNormal;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
         mat4 rlMatrix = modelMatrix;
         #ifdef USE_INSTANCING
           rlMatrix *= instanceMatrix;
         #endif
         rlPoint = (rlMatrix*vec4(transformed,1.)).xyz;
         rlNormal = mat3(rlMatrix)*normal;`
        )
      shader.fragmentShader =
        fragment +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight = rlShade(outgoingLight,diffuseColor.rgb,' +
            (pbr ? 'inverseTransformDirection(normal,viewMatrix)' : 'normalize(rlNormal)') +
            ');\n#include <opaque_fragment>'
        )
    }
  }

  /** Opaque casters use a reserved layer so decals, dust and sky are excluded. */
  cast(mesh: Mesh) {
    mesh.layers.enable(29)
  }

  /** Update before rendering mirrors or the main camera. A missing emitter disables the effect.
   * Passing an eye camera instead selects a handheld beam. All distances are world metres.
   */
  update(
    renderer: WebGLRenderer,
    scene: Scene,
    size: number,
    emitter: Emitter | undefined,
    eye?: PerspectiveCamera,
    revision = 0,
    intensity = 1
  ) {
    const u = this.uniforms
    const gain = size && (eye || emitter) ? intensity : 0
    if (this.oldGain !== gain) {
      this.version++
      this.oldGain = gain
    }
    u.rlGain.value = gain
    if (!size) {
      this.release()
      return
    }
    if (!gain) return
    eye?.updateWorldMatrix(true, false)
    if (this.target?.width !== size) {
      this.release()
      this.target = new WebGLRenderTarget(size, size, {
        depthTexture: new DepthTexture(size, size),
        generateMipmaps: false,
      })
      u.rlDepth.value = this.target.depthTexture
      u.rlTexel.value = 1 / size
      u.rlUltra.value = +(size >= 2048)
    } else if (this.revision === revision && this.cachedScene === scene && u.rlBeam.value === +!!eye) {
      // The game can animate a light in place or rebuild the same value each frame.
      if (eye && this.previous.equals(eye.matrixWorld)) return
      if (
        !eye &&
        emitter &&
        this.origin.x === emitter.x &&
        this.origin.y === emitter.y &&
        this.origin.z === emitter.z &&
        this.camera.far === emitter.range &&
        u.rlTint.value.equals(emitter.color) &&
        u.rlLength.value === (emitter.stripHalf ?? 0.45)
      )
        return
    }
    // A failed depth pass must never become a valid cache hit on retry.
    this.cachedScene = undefined
    const camera = this.camera
    camera.layers.set(29)
    camera.near = eye ? 0.065 : 0.16
    camera.far = eye ? 10 : emitter!.range
    camera.fov = eye ? 48 : 120
    u.rlBeam.value = +!!eye
    u.rlLength.value = 0
    if (eye) {
      this.previous.copy(eye.matrixWorld)
      eye.matrixWorld.decompose(camera.position, camera.quaternion, camera.scale)
      camera.scale.setScalar(1)
      camera.translateX(0.08)
      camera.translateY(-0.1)
      u.rlTint.value.set(0xffefd7)
    } else {
      const l = emitter!
      camera.position.set(l.x, l.y, l.z)
      camera.rotation.set(-Math.PI / 2, 0, 0)
      u.rlTint.value.copy(l.color)
      u.rlLength.value = l.stripHalf ?? 0.45
    }
    this.origin.copy(camera.position)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    u.rlTransform.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const previous = renderer.getRenderTarget()
    const previousMaterial = scene.overrideMaterial
    try {
      scene.overrideMaterial = this.override
      renderer.setRenderTarget(this.target)
      renderer.render(scene, camera)
      this.cachedScene = scene
      this.revision = revision
      this.version++
    } finally {
      renderer.setRenderTarget(previous)
      scene.overrideMaterial = previousMaterial
    }
  }

  private release() {
    this.target?.dispose()
    this.target = undefined
    this.cachedScene = undefined
    this.uniforms.rlDepth.value = null
    this.revision = -1
  }

  /** Release the cached depth texture, render target and depth shader. */
  dispose() {
    this.release()
    this.override.dispose()
  }
}
