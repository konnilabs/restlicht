import { canopy } from './canopy'
import * as T from 'three'
import type { Kit } from './kit'
import { random } from './levels'
import { reflectStrips, windowView } from './panorama'
import { paint } from './textures'

// Each continuous window wall opens onto a different district. The joins
// coincide with the two opaque partitions, never with the moving camera.
const views = [
  { start: 0, end: 4, name: 'rail', horizon: 0.545 },
  { start: 4, end: 13, name: 'canal', horizon: 0.535 },
  { start: 13, end: 25, name: 'towers', horizon: 0.52 },
]

const fragmentShader = `
  uniform float horizon;
  void main() {
    vec3 ray = pane - cameraPosition;
    ray /= length(ray.xz);
    vec3 hit = cylinder(ray);
    float angle = atan(hit.z, -hit.x);
    // Keep architectural proportions around the centre and make room
    // for the full 180 degrees at grazing angles along the facade.
    float u = .5 - angle * (.384 - .028 * angle * angle);
    float v = horizon + 1.15 * hit.y / radius;
    vec3 light = texture2D(panorama, vec2(u, v)).rgb;
    light = mix(vec3(.006, .012, .023), light, smoothstep(-.02, .07, v));
    light = mix(light, vec3(.009, .019, .036), smoothstep(.93, 1.06, v));
    // Blue transmission and a little reflected light at grazing incidence.
    float edge = pow(1. - abs(ray.x), 3.);
    light *= vec3(1.08, 1.14, 1.19) * (1. - .47 * edge);
    light += vec3(.003, .006, .011) * (1. + 2. * edge);
    gl_FragColor = vec4(light, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function city(k: Kit) {
  const sections = k.level.campaign
    ? [
        {
          start: 0,
          end: k.level.depth,
          name: ['rail', 'canal', 'towers'][(k.level.campaign.slot - 1) % 3],
          horizon: 0.53,
        },
      ]
    : views
  for (const { start, end, name, horizon } of sections) {
    const origin = new T.Vector3(0, 1.62, (start + end) / 2)
    const map = k.image('/assets/city/' + name + '.jpg')
    const uniforms = windowView(
      k,
      'city-' + name,
      origin,
      end - start,
      k.level.campaign ? 140 : 70,
      map,
      fragmentShader
    )
    uniforms.horizon = { value: horizon }
  }
  serviceRoof(k)
  if (k.level.campaign) {
    const panels = k.level.campaign.instances.filter((i) => i.model === 'panel').map((i) => [i.x, i.z])
    windowReflections(k, panels)
  }
}

// Local geometry at several depths moves independently of the city. The
// window frames, vents and antennas all use the same metre scale as the office.
function serviceRoof(k: Kit) {
  const { campaign, depth } = k.level
  const y = campaign ? canopy.y : -1.55
  const width = campaign ? canopy.width : 8
  const length = campaign ? depth + 2 * canopy.overhang : 48
  const mid = campaign ? depth / 2 : 12,
    start = mid - length / 2,
    end = mid + length / 2
  const steel = 0x26374a,
    shadow = 0x101b28,
    edge = 0x455b70
  const units = campaign
    ? campaign.instances.filter((i) => i.model === 'vent').map((i) => [i.x, i.z])
    : [
        [-4.8, 3.8],
        [-5.4, 12.6],
        [-3.6, 14.7],
        [-6.1, 21.5],
      ]
  const rand = random(2117)
  const pixels = campaign ? 4096 : 3072,
    sx = 512 / width,
    sz = pixels / length
  const map = paint(512, pixels, (g) => {
    g.fillStyle = '#182637'
    g.fillRect(0, 0, 512, pixels)
    for (let x = 0; x < 512; x += sx) {
      g.fillStyle = '#0a1422'
      g.fillRect(x, 0, 2, pixels)
      g.fillStyle = '#2c3b4e'
      g.fillRect(x + 2, 0, 1, pixels)
    }
    for (let i = 0; i < 38000; i++) {
      g.fillStyle = i % 2 ? '#070e1c44' : '#66819920'
      g.fillRect(rand() * 512, rand() * pixels, 1 + rand() * 7, 1 + rand() * 2)
    }
    // Project the spacing of the actual window mullions onto the sheet metal.
    const pitch = campaign ? 1.5 : 1.56
    const light = g.createLinearGradient(235, 0, 512, 0)
    light.addColorStop(0, '#95bff000')
    light.addColorStop(1, '#95bff03d')
    for (let z = 0; z < depth; z += pitch) {
      g.fillStyle = light
      g.fillRect(235, (z - start + 0.05) * sz, 277, (pitch - 0.1) * sz)
    }
    g.shadowColor = '#040a13'
    g.shadowBlur = 34
    g.fillStyle = '#0a1221'
    for (const [x, z] of units) g.fillRect((width + x - 0.44) * sx, (z - start - 0.84) * sz, 0.88 * sx, 1.68 * sz)
    if (campaign) {
      g.shadowBlur = 14
      g.fillStyle = '#060e1a99'
      g.fillRect((width - 2.43) * sx, 0, 0.5 * sx, pixels)
      g.fillRect(0, 0, 0.4 * sx, pixels)
      for (let z = 0; z < pixels; z += 3 * sz) {
        g.fillStyle = '#040d1988'
        g.fillRect(0, z, 512, 2)
        g.fillStyle = '#93b4cf40'
        g.fillRect(0, z + 2, 512, 1)
      }
    }
  })
  const roof = new T.Mesh(new T.PlaneGeometry(width, length), new T.MeshBasicMaterial({ map }))
  roof.name = 'service-roof'
  roof.rotation.x = -Math.PI / 2
  roof.position.set(-width / 2, y, mid)
  k.scene.add(roof)
  k.box(-width + 0.09, y + 0.12, mid, 0.17, 0.24, length, steel, 1)
  k.box(-width + 0.09, y + 0.25, mid, 0.21, 0.018, length, edge, 1)
  if (!campaign) for (const [x, z] of units) k.model('vent', x, y, z)
  // Two runs of insulated conduit, with a clamp at each expansion joint.
  for (const x of [-2.25, -2.05]) {
    k.pipe(x, y + 0.14, mid, 0.064, length, 'z', steel, 1)
    k.pipe(x, y + 0.199, mid, 0.009, length, 'z', edge, 1)
  }
  for (let z = campaign ? start + 1 : -4; z < (campaign ? end : 32); z += 1.8) {
    k.box(-2.15, y + 0.049, z, 0.45, 0.1, 0.14, shadow, 1)
    for (const x of [-2.25, -2.05]) k.pipe(x, y + 0.14, z, 0.076, 0.047, 'z', edge, 1)
  }
  const masts = campaign
    ? Array.from({ length: Math.ceil(depth / 12) + 1 }, (_, i) => i * 12 - 3)
    : [-3, 5.2, 16.4, 24.9]
  for (const z of masts) {
    const x = -width + 0.8,
      top = 1.75 + (campaign ? 0.5 : rand()) * 0.87
    k.box(x, y + 0.18, z, 0.53, 0.36, 0.53, shadow, 1)
    k.pipe(x, (top + y) / 2, z, 0.048, top - y, 'y', steel, 1, 0.02)
    for (const side of [-1, 1]) {
      k.box(x, top - 0.74, z + side * 0.25, 0.06, 0.033, 0.51, shadow, 1)
      k.box(x, top - 0.72, z + side * 0.48, 0.11, 0.81, 0.082, steel, 1)
    }
    k.pipe(x, top + 0.04, z, 0.036, 0.08, 'y', 0xff4131, 2.4)
  }
}

// A faint virtual image of the nearest ceiling tubes appears in the glass.
// Mirroring their physical locations makes the reflections track the eye.
export function windowReflections(k: Kit, panels: number[][]) {
  const close = panels.filter(([x]) => x <= 6)
  const map = paint(256, 128, (g) => {
    g.fillStyle = '#b7deff'
    for (const y of [44, 84]) {
      g.filter = 'blur(10px)'
      g.fillRect(41, y - 10, 174, 20)
      g.filter = 'blur(2px)'
      g.fillRect(42, y - 2, 172, 4)
    }
  })
  reflectStrips(k, close, 0, k.level.ceiling - 0.06, 1.6, 0.8, map, 0.085)
}
