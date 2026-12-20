import * as T from 'three'
import { base } from './architecture'
import { pipes } from './pipes'
import { FallingDrops } from './condensate'
import { hoseShadow } from './hosereel'
import { lamp } from './light'
import { random } from './levels'
import type { Kit } from './kit'
import type { Level, Rect } from './types'

// Floor openings. A 10 mm lip on drain.glb overlaps the concrete on every side.
const puddleDrain = { x: 20.7, z: 26.9, w: 0.94, d: 0.54 }
export const drains: Rect[] = [
  puddleDrain,
  { ...puddleDrain, x: 16.32, z: 19.9 },
  { ...puddleDrain, x: 2.3, z: 20 },
]

function shaft(k: Kit) {
  // The head of the light well sees the sky. Light falls off towards
  // the sill and both jambs so bloom preserves the silhouette of the steel.
  const backlight = new T.PlaneGeometry(2.31, 1.29, 12, 8)
  const uv = backlight.getAttribute('uv')
  const sky = new T.Color(0x94ddff)
  const colors = new Float32Array(uv.count * 3)
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) - 0.5
    sky.clone().multiplyScalar(0.94 + 0.95 * uv.getY(i) - 1.58 * u * u).toArray(colors, 3 * i)
  }
  backlight.setAttribute('color', new T.BufferAttribute(colors, 3))
  const light = new T.Mesh(backlight, new T.MeshBasicMaterial({ vertexColors: true }))
  light.name = 'shaft-light'
  light.rotation.y = -Math.PI / 2
  light.position.set(23.77, 2.34, 24.59)
  k.scene.add(light)
  k.model('shaft', 23.9, 2.34, 24.59, -Math.PI / 2)
  // One sheet per gap. The beams leave the 14 spaces between the 15 bars.
  const sheet = new T.PlaneGeometry(1, 1)
  const p = sheet.getAttribute('position')
  for (let j = 0; j < p.count; j++) {
    const t = p.getX(j) + 0.5
    p.setXYZ(j, 23.66 - 5.53 * t, 2.34 + 1.18 * p.getY(j) - t * 1.94, t * 0.38)
  }
  const scatter = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 v;
      void main(){
        float alpha=.05*pow(max(0.,1.-v.x),1.35)*smoothstep(0.,.19,min(v.y,1.-v.y));
        gl_FragColor=vec4(.25,.68,1.,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const beams = new T.InstancedMesh(sheet, scatter, 14)
  for (let i = 0; i < beams.count; i++) {
    beams.setMatrixAt(i, new T.Matrix4().makeTranslation(0, 0, 23.45 + (i + 0.5) * 0.162))
  }
  k.scene.add(beams)
  const rand = random(k.level.seed)
  const coords = new Float32Array(174 * 3)
  for (let i = 0; i < coords.length; i += 3) {
    coords[i] = 18.4 + rand() * 5.17
    coords[i + 1] = (coords[i] - 18.4) * 0.345 + rand() * 1.04
    coords[i + 2] = 23.62 + rand() * 2.22
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(coords, 3))
  const motes = new T.PointsMaterial({ color: 0xbcedff, size: 0.014, opacity: 0.5, depthWrite: false, transparent: true })
  motes.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `diffuseColor.a *= 1. - smoothstep(.08, .5, length(gl_PointCoord - .5));
       #include <opaque_fragment>`
    )
  }
  const dust = new T.Points(geo, motes)
  k.scene.add(dust)
  k.motion.push(() => {
    dust.visible = k.high.value > 0
    dust.position.y = 0.085 * Math.sin(k.elapsed.value * 0.7)
  })
}

const half = Math.PI / 2
// Wall centerline and outward yaw. The cage's local origin is the back of its plate.
const anchors = [
  [18, 28.28, half],
  [18, 23.3, half],
  [19.6, 13, 0],
  [22, 18.91, -half],
  [16.4, 22, Math.PI],
  [13, 13, 0],
  [8.6, 19, 0],
  [9, 26, Math.PI],
  [3.7, 16, 0],
  [0, 22.58, half],
  [2.7, 32, Math.PI],
  [10.78, 32, Math.PI],
  [12, 16.93, -half],
  [6.68, 16, Math.PI],
  [0, 11.38, half],
  [13.17, 10, 0],
  [21, 9.16, -half],
  [7.38, 7, 0],
  [3.2, 5.69, -half],
  [8.29, 0, 0],
  [12, 2.2, half],
  [18.89, 0, 0],
  [24, 7.25, -half],
  [14.5, 7, Math.PI],
]

const exhausts = [
  [18, 24.98, half],
  [8.4, 16, 0],
  [14.9, 10, 0],
]

// Leave both bends clear of the lamps and both wall circuits.
const junctions = [
  [18, 26.48, half],
  [22, 17.86, -half],
  [8.52, 16, Math.PI],
  [17.66, 0, 0],
]

// Lamp plates, grille gaskets and conduit seals sit flush on the wall.
// Skip a mount if a new opening leaves any of its width unsupported.
function wallMounts(level: Level, locations: number[][], halfWidth: number) {
  const fixtures: [number, number, number][] = []
  for (const [x, z, yaw] of locations) {
    const vertical = Math.abs(yaw) === half
    const wall = level.walls.find((w) =>
      vertical
        ? w.w < w.d && w.x === x && Math.abs(z - w.z) + halfWidth <= w.d / 2
        : w.d < w.w && w.z === z && Math.abs(x - w.x) + halfWidth <= w.w / 2
    )
    if (!wall) continue
    const offset = (vertical ? wall.w : wall.d) / 2
    fixtures.push([x + Math.sin(yaw) * offset, z + Math.cos(yaw) * offset, yaw])
  }
  return fixtures
}

export function tunnelFixtures(level: Level) {
  return wallMounts(level, anchors, 0.11)
}

export function buildTunnels(level: Level) {
  const fixtures = tunnelFixtures(level)
  const lamps = fixtures.map(([x, z, a]) =>
    lamp(x + Math.sin(a) * 0.34, 2.09, z + Math.cos(a) * 0.34, 0xff983d, 25, 5.89)
  )
  lamps.push(lamp(22.84, 2.31, 24.53, 0x8acfff, 35, 7.55), lamp(20.25, 1.88, 24.9, 0x66c8ff, 11, 4.6))
  const k = base(level, lamps, drains)
  for (const { x, z } of drains) k.model('drain', x, 0, z)
  for (const [x, z, a] of fixtures) k.model('cage', x, 2.11, z, a)
  for (const [x, z, a] of wallMounts(level, exhausts, 0.55)) k.model('grille', x, 1.95, z, a)
  for (const [x, z, a] of wallMounts(level, junctions, 0.54)) k.model('junctionbox', x, 1.55, z, a)
  // The sleeve opens towards the concrete. Seat each inner face directly
  // against the actual end of the wall, below the return bend in the pipe.
  for (const x of [18, 22]) {
    const [near, far] = level.walls.filter((w) => w.x === x && w.w === 0.2).sort((a, b) => a.z - b.z)
    if (!near || !far) continue
    k.model('cornerguard', x, 0.72, near.z + near.d / 2)
    k.model('cornerguard', x, 0.72, far.z - far.d / 2, Math.PI)
  }
  // Mount the controller between the two pipes on the south face of the bend.
  const wall = level.walls.find((w) => w.z === 10 && Math.abs(11.1 - w.x) + 0.5 <= w.w / 2)
  if (wall) k.model('controller', 11.1, 1.8, wall.z + wall.d / 2)
  // The inlet sits 15 cm left of the hub and wraps the lower wall pipe.
  const branch = level.walls.find((w) => w.z === 13 && Math.abs(14 - w.x) + 0.54 <= w.w / 2)
  if (branch) {
    const z = branch.z + branch.d / 2
    k.model('hosereel', 14, 1.8, z)
    const shadow = hoseShadow()
    shadow.position.set(14, 1.8, z)
    k.scene.add(shadow)
  }
  pipes(k)
  k.model('condensate', 20.125, level.ceiling, 24.57)
  if (k.puddles) {
    k.puddles.falling = new FallingDrops(level.ceiling - 0.705)
    k.scene.add(k.puddles.falling)
  }
  for (const { kind, x, z, yaw } of level.obstacles) {
    if (kind === 'pump') {
      k.model('pump', x, 0, z, yaw)
      // Local valve anchor. The spool's pipe axis is 132 mm in front of this pad.
      k.model('valve', x + Math.sin(yaw) * 0.126, 1.53, z + Math.cos(yaw) * 0.126, yaw)
    }
    if (kind === 'crate') {
      // The two southern recesses open north. Face their latches into the aisle.
      k.model('crate', x, 0, z, z > level.depth - 1.2 ? Math.PI : yaw)
    }
  }
  k.label('P – 03', 18.126, 1.73, 28.32, 1.25, 0.38, half, '#332d23', '#f9b350', 0.81)
  k.label('02    /    PUMPEN', 19.96, 1.8, 13.118, 2.26, 0.36, 0, '#38352e', '#ffca73', 0.82)
  shaft(k)
  return k
}
