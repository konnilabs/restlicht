import { profiles } from '@engine/lighting'
import * as T from 'three'
import { classicTunnelsSurface, waterFilm } from './materials'
import { waterGrain, waterPatch, waterline } from './standingWater'
import { dropAge, recording, type DropClock } from './drops'
import { outlets, type FallingDrops } from './condensate'

// Reflect through a fixed patch of the ground, viewed from the eye mirrored in
// y=0. Its four corners form an off-axis near plane. Camera yaw and FOV do not
// affect this image. The grate, pipes and off-screen lights stay in registration.
const patch = new T.Vector4(...waterPatch)
const bounds = new T.Box3(
  new T.Vector3(patch.x, 0, patch.y),
  new T.Vector3(patch.x + patch.z, 0, patch.y + patch.w)
)

export function reflectedCamera(mirror: T.PerspectiveCamera, eye: T.Vector3) {
  mirror.position.set(eye.x, -eye.y, eye.z)
  mirror.rotation.x = Math.PI / 2
  mirror.near = eye.y
  mirror.far = eye.y + 4
  const x = patch.x - eye.x, z = patch.y - eye.z
  mirror.projectionMatrix.makePerspective(x, x + patch.z, z + patch.w, z, mirror.near, mirror.far)
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  mirror.updateMatrixWorld()
}

function grain() {
  const map = new T.DataTexture(waterGrain(), 256, 256, T.RGFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export class Puddles {
  clock?: () => DropClock | undefined
  falling?: FallingDrops
  constructor(private floor: T.Material) {}
  private lightingVersion = -1
  private target = new T.WebGLRenderTarget(1, 1)
  private mirror = new T.PerspectiveCamera()
  private frustum = new T.Frustum()
  private projection = new T.Matrix4()
  private texture = grain()
  private time = { value: -1 }
  private distanceFade = { value: 0 }
  private drops = [new T.Vector3(), new T.Vector3()]
  private steps = Array.from({ length: 3 }, () => new T.Vector3(0, 0, -2))
  private nextStep = 0

  step(x: number, z: number, elapsed: number) {
    if (classicTunnelsSurface(x, z) !== waterFilm) return
    this.steps[this.nextStep].set(x, z, elapsed)
    this.nextStep = (this.nextStep + 1) % this.steps.length
  }

  bind(shader: T.WebGLProgramParametersWithUniforms) {
    Object.assign(shader.uniforms, {
      uWaterRoughness: { value: waterFilm.light.roughness }, uWaterGloss: { value: waterFilm.light.reflectance },
      uPatch: { value: patch }, uGrain: { value: this.texture }, uMirror: { value: this.target.texture },
      uSteps: { value: this.steps }, uDrops: { value: this.drops }, uWaterTime: this.time, uReflection: this.distanceFade,
    })
    shader.fragmentShader = water + shader.fragmentShader
  }

  update(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, high: number, elapsed: number, lightingVersion = 0) {
    const eye = camera.position
    this.distanceFade.value = 1 - T.MathUtils.smoothstep(bounds.distanceToPoint(eye), 7, 10)
    if (this.falling) this.falling.visible = this.distanceFade.value > 0
    if (!this.distanceFade.value) return
    // The spouts are visible when looking up, even with the floor out of view.
    if (this.time.value !== elapsed) {
      this.time.value = elapsed
      const clock = this.clock?.()
      const loop = clock?.loop ?? recording
      const time = clock?.time ?? elapsed
      for (const drop of this.drops) drop.z = -1
      let n = 0
      let a = Infinity, b = Infinity
      for (let i = 0; i < loop.onsets.length; i++) {
        const age = dropAge(loop, time, i)
        const remaining = loop.duration / loop.rate - age
        if (i % 2) b = Math.min(b, remaining)
        else a = Math.min(a, remaining)
        if (age < 1.65 && n < 2) {
          const [x, z] = outlets[i % 2]
          this.drops[n++].set(x, z, age)
        }
      }
      this.falling?.place(0, elapsed ? a : Infinity)
      this.falling?.place(1, elapsed ? b : Infinity)
    }
    camera.updateMatrixWorld()
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!this.frustum.setFromProjectionMatrix(this.projection).intersectsBox(bounds)) return
    const width = (high === 2 ? profiles.Ultra : high ? profiles.Hoch : profiles.Sparsam).reflectionSize
    if (this.lightingVersion === lightingVersion && this.target.width === width && eye.x === this.mirror.position.x &&
        eye.z === this.mirror.position.z && eye.y === -this.mirror.position.y) return
    this.target.texture.type = high && renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
    this.target.setSize(width, Math.round(width * patch.w / patch.z))
    reflectedCamera(this.mirror, eye)
    const previous = renderer.getRenderTarget()
    this.floor.visible = false
    // The mirror is cached between camera moves. Keep moving beads out of it.
    if (this.falling) this.falling.visible = false
    try {
      renderer.setRenderTarget(this.target)
      renderer.render(scene, this.mirror)
      this.lightingVersion = lightingVersion
    } finally {
      renderer.setRenderTarget(previous)
      this.floor.visible = true
      if (this.falling) this.falling.visible = true
    }
  }

  dispose() {
    this.target.dispose()
    this.texture.dispose()
  }
}

const water = /* glsl */ `
uniform vec4 uPatch;
uniform sampler2D uGrain, uMirror;
uniform float uWaterTime, uReflection, uWaterRoughness, uWaterGloss;
uniform vec3 uDrops[2], uSteps[3];

vec2 noiseAt(vec2 p) { return texture2D(uGrain, p / 256.).rg - .5; }
float lobe(vec2 p, vec2 extent) {
  return (length(p / extent) - 1.) * min(extent.x, extent.y);
}

vec3 wetConcrete(vec3 dry, vec2 point, vec3 viewDir) {
  vec2 uv = (point - uPatch.xy) / uPatch.zw;
  if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return dry;
  ${waterline}
  float aa = clamp(fwidth(edge)*.65,.0025,.032);
  float film = 1. - smoothstep(-aa,aa,edge);
  float damp = 1. - smoothstep(-.018,.158,edge+.045*grit.g);
  if (damp <= 0.) return dry;
  vec3 base = dry * (1.-.44*damp-.27*film);
  vec2 flow = vec2(.09,.07) * uWaterTime;
  vec2 slope = .0038*noiseAt(12.*p+flow) + .0016*noiseAt(29.*p-flow.yx) + .0009*grit;
  slope *= .75 + 3.*uWaterRoughness;
  slope += .006*grain * smoothstep(-.16,0.,edge);
  float crest = 0.;
  for (int i=0; i<5; ++i) {
    bool foot = i>=2;
    vec3 impact;
    if (foot) impact = uSteps[i-2];
    else impact = uDrops[i];
    float t = foot ? uWaterTime-impact.z : impact.z;
    if (t < 0. || t > (foot ? .85 : 1.65)) continue;
    vec2 d = point - impact.xy;
    float r = length(d);
    float s = r - (foot ? .1+.72*t : .52*t);
    float band = (s + .032) / ((foot ? .095 : .05) + .043*t);
    if (abs(band)>2.7) continue;
    float strength = exp(-band*band-1.6*t) * smoothstep(0.,.04,t) * (1.-smoothstep(1.1,1.65,t));
    if (foot) strength *= .72*(1.-smoothstep(.42,.85,t));
    float phase = (foot ? 56. : 108.)*s - 90.*s*s;
    slope += .047*strength*cos(phase) * d/max(r,.012);
    crest += strength * sin(phase);
  }
  // Distort the reflected image in metres, with a broader footprint at low angles.
  float grazing = 1. - clamp(viewDir.y,0.,1.);
  vec2 sampleUV = uv + (slope*(2.5+3.*grazing) + grain*.045*(1.-film))/uPatch.zw;
  vec3 reflection = texture2D(uMirror,sampleUV).rgb;
  float fresnel = .052 + .77*pow(grazing,5.);
  float rim = (1.-smoothstep(.0,.012,abs(edge+.004))) * (.32+grain.y*.44);
  float weight = clamp(fresnel * (film + .18*damp) + rim*.13 + .14*crest,0.,uWaterGloss);
  return mix(base,reflection,weight*uReflection);
}
`
