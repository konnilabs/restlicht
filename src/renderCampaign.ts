import { floorFinish } from './materials'
import { exitSurround } from './portal'
import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { Kit } from './kit'
import { switchablePanel } from './lightingBake'
import { campaignLamps } from './light'
import { city } from './city'
import { closedSign } from './airport'
import { airfield } from './airfield'
import { parkedTug } from './tug'
import { baggageSizer } from './sizer'
import { gatePrint } from './gateplates'
import type { CampaignLevel, Wall } from './campaign'

// Architectural meshes follow the exported faces. All coordinates, including
// the support points of fixtures and props, are already in world space.
export function renderCampaign(level: CampaignLevel) {
  const { campaign: c, id, ceiling: h, width, depth } = level
  const office = id === 'office',
    air = id === 'airport',
    basement = id === 'tunnels'
  const k = new Kit(level, campaignLamps(c))
  const steel = basement ? 0x363a39 : air ? 0x253444 : 0x344656
  const plaster = basement ? 0x9b9891 : air ? 0xb9c3cc : 0xbac7cd
  const half = Math.PI / 2
  for (const r of c.rooms) {
    // Use whole tile repeats so the joints line up across open hall modules.
    k.plane(
      r.x,
      0,
      r.z,
      r.w,
      r.d,
      0,
      -half,
      office ? 0x757f92 : air ? 0xc1bcb3 : 0x666464,
      floorFinish(id),
      office ? 0.98 : air ? r.w / 6 : 1.75,
      air ? 0.19 : 0.165
    )
    k.plane(
      r.x,
      h,
      r.z,
      r.w,
      r.d,
      0,
      half,
      basement ? 0x666c6d : 0xc9d2d7,
      basement ? 'concrete' : office ? 'ceiling' : 'metal',
      office ? 1.25 : air ? r.w / 5 : 1.95,
      0.36
    )
    if (air) {
      // Inlaid wayfinding lines run through clear circulation lanes only.
      const dye = r.landmark ? 0xc1974a : 0x5d7485
      const inset = 0.68
      for (const s of [-1, 1]) {
        k.box(r.x + s * inset, 0.002, r.z, 0.038, 0.004, inset * 2 + 0.038, dye)
        k.box(r.x, 0.002, r.z + s * inset, inset * 2 - 0.038, 0.004, 0.038, dye)
      }
      for (const opening of c.portals.filter((p) => p.a === r.id || p.b === r.id)) {
        const horizontal = opening.z === r.z
        for (const s of [-1, 1]) {
          const shift = (inset + 0.019) / 2
          const x = (r.x + opening.x) / 2 + (horizontal ? Math.sign(opening.x - r.x) * shift : s * 0.59)
          const z = (r.z + opening.z) / 2 + (horizontal ? s * 0.59 : Math.sign(opening.z - r.z) * shift)
          k.box(
            x,
            0.002,
            z,
            horizontal ? r.w / 2 - shift * 2 : 0.038,
            0.004,
            horizontal ? 0.038 : r.d / 2 - shift * 2,
            dye
          )
        }
      }
    }
    if (basement) {
      for (const dx of [-0.875, -0.505, 0.505, 0.875]) {
        const x = r.x + dx,
          y = h - 0.29
        k.pipe(x, y, r.z, 0.125, r.d, 'z', dx < 0 ? 0x894637 : 0x868986)
        for (const end of [-1, 1]) k.pipe(x, y, r.z + end * (r.d / 2 - 0.28), 0.146, 0.092, 'z', 0x444849)
      }
    }
  }
  const glass = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.18,
    color: 0x71a1b8,
    side: DoubleSide,
    depthWrite: false,
  })
  function wall(wall: Wall) {
    const { x, z, w, d, surface } = wall
    if (surface === 'upright' || surface === 'window') return
    const vertical = w < d
    const span = vertical ? d : w
    if (surface === 'glass') {
      const pane = new Mesh(new PlaneGeometry(span, h), glass)
      pane.position.set(x, h / 2, z)
      pane.rotation.y = vertical ? half : 0
      k.scene.add(pane)
      for (let u = -span / 2; u <= span / 2 + 0.001; u += span / 4)
        k.box(
          x + (vertical ? 0 : u),
          h / 2,
          z + (vertical ? u : 0),
          vertical ? 0.18 : 0.064,
          h,
          vertical ? 0.064 : 0.18,
          steel
        )
      for (const y of [1.12, 1.24, 2.52]) k.box(x, y, z, w, 0.032, d, 0x899fac)
    } else {
      const face = (X: number, Z: number, length: number, yaw: number) => {
        if (X < 0 || Z < 0 || X > width || Z > depth) return
        k.plane(
          X,
          h / 2,
          Z,
          length,
          h,
          yaw,
          0,
          plaster,
          basement ? 'concrete' : 'plaster',
          basement ? 1.74 : 2.6,
          0.24
        )
      }
      for (const s of [-1, 1]) {
        // Cut ends are inside a return or covered by the matching jamb.
        // Drawing coplanar caps here would flicker against the steel.
        if (vertical) face(x + (s * w) / 2, z, d, s * half)
        else face(x, z + (s * d) / 2, w, s > 0 ? 0 : Math.PI)
      }
    }
    k.box(x, 0.066, z, w + 0.023, 0.132, d + 0.023, steel)
    k.box(x, h - 0.048, z, w + 0.028, 0.096, d + 0.028, steel)
    if (air) {
      k.box(x, 4.52, z, w + 0.023, 0.19, d + 0.023, 0x405569)
      k.box(x, 4.34, z, w + 0.018, 0.031, d + 0.018, 0x637787)
    }
    if (basement) k.box(x, 0.26, z, w + 0.025, 0.051, d + 0.025, 0x403b37)
  }
  for (const w of level.walls) wall(w)
  const joins = new Map<string, { x: number; z: number; across: number; along: number }>()
  for (const p of c.portals) {
    const { x, z, w, d } = p
    const vertical = w < d
    const span = Math.max(w, d)
    const head = p.height ?? h
    // An open seam is still a portal for visibility and navigation, but has
    // no physical lintel, trim or sign. Count the missing walls at each end.
    if (air && head === h && span === (vertical ? c.rooms[p.a].d : c.rooms[p.a].w)) {
      for (const s of [-0.5, 0.5]) {
        const X = vertical ? x : x + s * w
        const Z = vertical ? z + s * d : z
        const id = X + '/' + Z
        const join = joins.get(id) ?? { x: X, z: Z, across: 0, along: 0 }
        if (vertical) join.along++
        else join.across++
        joins.set(id, join)
      }
      continue
    }
    const feature = [c.rooms[p.a], c.rooms[p.b]].find((r) => r.landmark)
    const trim = feature ? (air ? 0xdd9f43 : basement ? 0xba6b36 : 0xab8353) : steel
    const box = (u: number, y: number, length: number, height: number, thick: number, col: number) =>
      k.box(
        x + (vertical ? 0 : u),
        y,
        z + (vertical ? u : 0),
        vertical ? thick : length,
        height,
        vertical ? length : thick,
        col
      )
    // The jamb uprights stay on the solid side of the measured clear span.
    for (const s of [-1, 1]) box(s * (span / 2 + 0.042), head / 2, 0.084, head, 0.238, trim)
    for (const s of [-1, 1]) {
      const yaw = vertical ? s * half : s > 0 ? 0 : Math.PI
      k.plane(
        x + (vertical ? s * 0.1 : 0),
        (h + head) / 2,
        z + (vertical ? 0 : s * 0.1),
        span,
        h - head,
        yaw,
        0,
        plaster,
        basement ? 'concrete' : 'plaster',
        basement ? 1.74 : 2.6,
        0.24
      )
    }
    box(0, h - 0.048, span, 0.096, 0.228, steel)
    box(0, head + 0.045, span + 0.168, 0.09, 0.248, trim)
    // Pump-room numbers are printed on the enamel GLBs in the instance list.
    if (feature && !basement) {
      const yaw = vertical ? (feature.x > x ? -half : half) : feature.z > z ? Math.PI : 0
      k.label(
        feature.landmark!.toUpperCase() + '   /   ' + String(feature.id + 1).padStart(2, '0'),
        x + Math.sin(yaw) * 0.108,
        head + (air ? 0.46 : 0.28),
        z + Math.cos(yaw) * 0.108,
        air ? 2.94 : 1.66,
        air ? 0.53 : 0.278,
        yaw,
        air ? '#122739' : '#54402f',
        air ? '#ffcd76' : '#fff2dc',
        0.95
      )
    }
  }
  // Two perpendicular openings expose a return. A third exposes a single
  // cut end. Four join in the middle of a hall, where nothing should stand.
  for (const { x, z, across, along } of joins.values()) {
    if (!across || !along || across + along === 4) continue
    k.box(x, h / 2, z, along === 2 ? 0.024 : 0.204, h, across === 2 ? 0.024 : 0.204, steel)
  }
  if (!basement) {
    const x = air ? width : 0
    if (air) {
      airfield(k)
      parkedTug(k)
    } else city(k)
    for (const y of [0.16, h - 0.16]) k.box(x, y, depth / 2, 0.32, 0.32, depth, steel)
    k.box(x, air ? 3.68 : 2.36, depth / 2, 0.22, 0.11, depth, steel)
    for (let z = 0; z <= depth + 0.01; z += air ? 2.5 : 1.5) k.box(x, h / 2, z, 0.24, h, 0.095, steel)
    if (office)
      for (let y = 2.24; y < 2.89; y += 0.085) k.box(0.127, y, depth / 2, 0.082, 0.016, depth, 0x848991, 0, 0, -0.5)
  }
  for (const { id: mount, model, x, y, z, yaw, variant, scale } of c.instances) {
    if (model === 'sizer') baggageSizer(k, x, z, yaw)
    else k.model(model, x, y, z, yaw, switchablePanel(c.id, mount) ? 'auto' : variant, scale)
    if (model === 'counter')
      k.picture(closedSign(), x + Math.sin(yaw) * 0.48, 0.581, z + Math.cos(yaw) * 0.48, 1.28, 0.32, yaw, 0.87)
    if (model === 'gateplate')
      k.picture(gatePrint(variant!), x + Math.sin(yaw) * 0.067, y, z + Math.cos(yaw) * 0.067, 1.66, 1.66, yaw, 0.92)
  }
  exitSurround(k)
  return k
}
