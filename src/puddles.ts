import * as T from 'three'
import { random } from './levels'
import { dropAge, recording, type DropClock } from './drops'
import { outlets, type FallingDrops } from './condensate'

// Reflect through a fixed patch of the ground, viewed from the eye mirrored in
// y=0. Its four corners form an off-axis near plane. Camera yaw and FOV do not
// affect this image. The grate, pipes and off-screen lights stay in registration.
const patch = new T.Vector4(18.14, 22.20, 4.3, 5.55)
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
  const rand = random(2308)
  const data = Uint8Array.from({ length: 256 * 256 * 2 }, () => rand() * 256)
  const map = new T.DataTexture(data, 256, 256, T.RGFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export class Puddles {
  clock?: () => DropClock | undefined
  falling?: FallingDrops
  constructor(private floor: T.Material) {}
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
    // Limit footfalls to the continuously flooded centre of the depression.
    if (Math.hypot((x - 20.3) / 1.04, (z - 24.93) / 1.25) > 1) return
    this.steps[this.nextStep].set(x, z, elapsed)
    this.nextStep = (this.nextStep + 1) % this.steps.length
  }

  bind(shader: T.WebGLProgramParametersWithUniforms) {
    Object.assign(shader.uniforms, {
      uPatch: { value: patch }, uGrain: { value: this.texture }, uMirror: { value: this.target.texture },
      uSteps: { value: this.steps }, uDrops: { value: this.drops }, uWaterTime: this.time, uReflection: this.distanceFade,
    })
    shader.fragmentShader = water + shader.fragmentShader
  }

  update(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, high: number, elapsed: number) {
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
    const width = high ? 768 : 320
    if (this.target.width === width && eye.x === this.mirror.position.x &&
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
uniform float uWaterTime, uReflection;
uniform vec3 uDrops[2], uSteps[3];

vec2 noiseAt(vec2 p) { return texture2D(uGrain, p / 256.).rg - .5; }
float lobe(vec2 p, vec2 extent) {
  return (length(p / extent) - 1.) * min(extent.x, extent.y);
}

vec3 wetConcrete(vec3 dry, vec2 point, vec3 viewDir) {
  vec2 uv = (point - uPatch.xy) / uPatch.zw;
  if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return dry;
  vec2 p = point - vec2(20.3,24.93);
  // A fixed shallow depression, lobes at low spots and damp, porous margins.
  vec2 grain = noiseAt(p * 14.);
  vec2 grit = noiseAt(p * 76.);
  vec2 q = p + .49*noiseAt(1.87*p) + .21*noiseAt(5.3*p) + .085*grain + .023*grit;
  float edge = min(lobe(q, vec2(1.37,1.52)), lobe(q-vec2(.34,1.17),vec2(.65,.69)));
  edge = min(edge,lobe(q-vec2(-.45,-1.23),vec2(.73,.65)));
  edge = min(edge,lobe(q-vec2(1.15,-.67),vec2(.51,.42)));
  edge = min(edge,lobe(q-vec2(-1.18,.79),vec2(.36,.3)));
  edge = min(edge,lobe(q-vec2(-.68,1.48),vec2(.23,.14)));
  edge = min(edge,lobe(q-vec2(.75,-1.49),vec2(.26,.17)));
  edge = min(edge,lobe(q-vec2(-1.16,1.43),vec2(.13,.09)));
  edge = min(edge,lobe(q-vec2(.22,1.86),vec2(.31,.19)));
  edge = min(edge,lobe(q-vec2(.88,1.73),vec2(.18,.08)));
  edge = min(edge,lobe(q-vec2(-.33,1.99),vec2(.12,.06)));
  edge = min(edge,lobe(q-vec2(.97,2.14),vec2(.21,.105)));
  // Thin, disconnected beads in the depressions of the rough concrete.
  edge = min(edge, .245 + .52*grain.x + .21*grit.y + .46*max(0.,edge-.11));
  float border = min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  edge = max(edge,.27 - 6.*border);
  float aa = clamp(fwidth(edge)*.65,.0025,.032);
  float film = 1. - smoothstep(-aa,aa,edge);
  float damp = 1. - smoothstep(-.018,.158,edge+.045*grit.g);
  if (damp <= 0.) return dry;
  vec3 base = dry * (1.-.44*damp-.27*film);
  vec2 flow = vec2(.09,.07) * uWaterTime;
  vec2 slope = .0038*noiseAt(12.*p+flow) + .0016*noiseAt(29.*p-flow.yx) + .0009*grit;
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
  float weight = clamp(fresnel * (film + .18*damp) + rim*.13 + .14*crest,0.,.86);
  return mix(base,reflection,weight*uReflection);
}
`
