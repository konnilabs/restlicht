import { airstairsMount } from '../../src/airstairsMount'
import { archiveMount } from '../../src/archiveMount'
import { gatemicMount } from '../../src/gatemicMount'
import { canopy } from '../../src/canopy'
import type { CampaignLevel, Instance, LightAnchor, ModelId, Point, Portal, Room, Wall } from '../../src/campaign'
import type { Prop, Rect } from '../../src/types'
import { stream } from './layout'
import { inventory, models, resolveAsset, roleOf, rules } from './assetsInventory'
export { inventory, resolveAsset } from './assetsInventory'

type Face = Point & { wall: Wall; yaw: number; span: number }
type Volume = Rect & { bottom: number; top: number }
type Space = { item: Instance; bounds: Volume; use: Volume; collider?: Prop }
const half = Math.PI / 2
const tolerance = 0.0006
const eq = (a: number, b: number) => Math.abs(a - b) < tolerance
const within = (a: Rect, b: Rect, pad = 0) =>
  2 * (Math.abs(a.x - b.x) + pad) + a.w <= b.w + tolerance &&
  2 * (Math.abs(a.z - b.z) + pad) + a.d <= b.d + tolerance
const intersects = (a: Rect, b: Rect, pad = 0) =>
  2 * Math.abs(a.x - b.x) + tolerance < a.w + b.w + pad * 2 &&
  2 * Math.abs(a.z - b.z) + tolerance < a.d + b.d + pad * 2
const collides = (a: Volume, b: Volume) =>
  a.bottom < b.top - tolerance && b.bottom < a.top - tolerance && intersects(a, b, 0.025)

function offset(p: Point & { yaw: number }, u: number, v: number) {
  const c = Math.round(Math.cos(p.yaw)),
    s = Math.round(Math.sin(p.yaw))
  return { x: p.x + c * u + s * v, z: p.z - s * u + c * v }
}

// Leave the same service gap behind the cooler as behind a cabinet.
const coolerAt = (e: Face) => offset(e, 0, 0.13 - models.cooler.min[2])

function bellowsAt(traverse: Instance) {
  // On the fourth pipe, clear of the hanger and both end collars.
  const [x, y, z] = models.traverse.anchors.pipe4
  return { ...offset(traverse, x, z - 1.1), y: traverse.y + y }
}

// Campaign transforms are multiples of 90°, so a transformed box remains
// axis-aligned. Reject other angles rather than shrinking the footprint.
function footprint(p: Instance, x: number, z: number, w: number, d: number) {
  const turned = Math.abs(Math.sin(p.yaw)) > 0.5
  return { ...offset(p, x * p.scale, z * p.scale), w: (turned ? d : w) * p.scale, d: (turned ? w : d) * p.scale }
}

function occupied(item: Instance): Space {
  const { model, yaw, scale, y } = item,
    {
      min,
      max,
      dimensions: [w, , d],
      collision,
    } = models[model]
  const x = (min[0] + max[0]) / 2,
    z = (min[2] + max[2]) / 2
  const bounds = { ...footprint(item, x, z, w, d), bottom: y + min[1] * scale, top: y + max[1] * scale }
  const front = rules[model].clearance
  const use = { ...bounds, ...footprint(item, x, z + ((model === 'chair' ? -1 : 1) * front) / 2, w, d + front) }
  const body = collision[0]
  if (!body || rules[model].surface !== 'floor') return { item, bounds, use }
  const [cx, , cz] = body.center
  const [width, , depth] = body.type === 'box' ? body.size : [body.radius * 2, 0, body.radius * 2]
  const rect = footprint(item, cx, cz, width, depth)
  return { item, bounds, use, collider: { ...rect, kind: item.role as Prop['kind'], yaw } }
}

function landing(p: Portal) {
  return { ...p, w: p.w + (p.w < p.d ? 2 : 0), d: p.d + (p.w > p.d ? 2 : 0) }
}

// Test a full-width opening against the original fit-out. Only the landing
// and the two supports change. The path from the room centre stays the same.
export function freeAirportPassages(level: CampaignLevel) {
  const { rooms, instances, portals } = level.campaign
  const byRoom = rooms.map(() => [] as Space[])
  for (const i of instances) byRoom[i.room].push(occupied(i))
  const free = new Set<string>()
  for (const p of portals) {
    if (rooms[p.a].landmark || rooms[p.b].landmark) continue
    const horizontal = p.w > p.d
    const wall = (horizontal ? 'h' : 'v') + p.x + '-' + p.z + '/'
    const clear = landing({ ...p, [horizontal ? 'w' : 'd']: rooms[p.a].w })
    const blocked = ({ item, bounds, collider }: Space) =>
      item.mount.startsWith(wall) ||
      (bounds.bottom < 1.8 && (intersects(clear, bounds) || (collider && intersects(clear, collider))))
    if (!byRoom[p.a].some(blocked) && !byRoom[p.b].some(blocked)) free.add(p.a + '/' + p.b)
  }
  return free
}

function context(level: CampaignLevel, room: Room) {
  const edges: Face[] = [],
    exits = level.campaign.portals.filter((p) => p.a === room.id || p.b === room.id)
  const keep: Rect[] = [{ x: room.x, z: room.z, w: 1.4, d: 1.4 }]
  for (const p of exits) {
    keep.push({
      x: (room.x + p.x) / 2,
      z: (room.z + p.z) / 2,
      w: Math.abs(p.x - room.x) + 1.2,
      d: Math.abs(p.z - room.z) + 1.2,
    })
    keep.push(landing(p))
  }
  if (room.id === level.campaign.spawn) keep.push({ ...level.start, w: 1.6, d: 1.6 })
  if (room.id === level.campaign.goal) keep.push({ x: level.exit.x, z: room.z / 2, w: 3.2, d: room.z + 1.6 })
  for (const wall of level.walls) {
    if (wall.surface !== 'solid' || !intersects(wall, room)) continue
    const vertical = wall.w < wall.d
    const axis = vertical ? 'x' : 'z',
      tangent = vertical ? 'z' : 'x'
    const width = vertical ? 'w' : 'd',
      depth = vertical ? 'd' : 'w'
    const side = Math.sign(room[axis] - wall[axis])
    if (!eq(Math.abs(room[axis] - wall[axis]), room[width] / 2)) continue
    const low = Math.max(room[tangent] - room[depth] / 2 + 0.16, wall[tangent] - wall[depth] / 2 + 0.055)
    const high = Math.min(room[tangent] + room[depth] / 2 - 0.16, wall[tangent] + wall[depth] / 2 - 0.055)
    if (high - low < 0.22) continue
    const edge = {
      x: wall.x,
      z: wall.z,
      wall,
      span: high - low,
      yaw: vertical ? side * half : side > 0 ? 0 : Math.PI,
    }
    edge[axis] += (side * wall[width]) / 2
    edge[tangent] = (high + low) / 2
    edges.push(edge)
  }
  const guides = exits.filter((p) => {
    const adjacent = level.campaign.rooms[p.a === room.id ? p.b : p.a]
    return adjacent.zone === 'junction' || !!adjacent.landmark
  })
  return { edges, keep, guides, exits }
}
type Context = ReturnType<typeof context>

// The four overhead pipes run north/south. Only a horizontal lintel without
// a pump-room sign can take a pair of flanges, one for each pair of pipes.
function sleeveSupport(level: CampaignLevel, room: Room, p: Portal) {
  const { rooms } = level.campaign
  if (
    p.w <= p.d ||
    !eq(room.x, p.x) ||
    !eq(Math.abs(room.z - p.z), room.d / 2) ||
    rooms[p.a].landmark ||
    rooms[p.b].landmark ||
    (p.height ?? level.ceiling) + 0.09 > level.ceiling - 0.29 + models.pipesleeve.min[1]
  ) return
  const side = Math.sign(room.z - p.z)
  return {
    mount: 'lintel/' + p.a + '/' + p.b,
    yaw: side > 0 ? 0 : Math.PI,
    y: level.ceiling - 0.29,
    z: p.z + side * p.d / 2,
  }
}

// Anchor on the corridor side of each lintel. Allow 30 mm above the trim.
function pumpSignAt(level: CampaignLevel, room: Room, p: Portal) {
  const target = level.campaign.rooms[p.a === room.id ? p.b : p.a]
  if (!target.landmark || p.height === undefined || p.height >= level.ceiling) return
  const side = p.w < p.d
  const yaw = side ? Math.sign(room.x - p.x) * half : room.z > p.z ? 0 : Math.PI
  return {
    ...offset({ ...p, yaw }, 0, Math.min(p.w, p.d) / 2),
    y: p.height + 0.09 + 0.03 - models.pumpsign.min[1],
    yaw,
    mount: 'lintel/' + p.a + '/' + p.b,
    variant: String(target.id + 1).padStart(2, '0'),
  }
}

function issue(level: CampaignLevel, room: Room, ctx: Context, space: Space, existing: Space[]) {
  const { bounds, use, collider, item } = space
  const { model, mount } = item
  const rule = rules[model]
  if (rule.surface === 'apron' || rule.surface === 'roof' || model === 'exit') return
  if (!within(use, room, 0.1) || bounds.bottom < -tolerance || bounds.top > level.ceiling + tolerance)
    return 'Trägerfläche / Freiraum'
  if (level.lowCeilings?.some((r) => intersects(r, use) && r.clearance < bounds.top)) return 'Kopfhöhe'
  if (
    room.id === level.campaign.goal &&
    bounds.bottom < models.exit.max[1] &&
    intersects(bounds, { x: level.exit.x, z: level.exit.z / 2, w: 3.1, d: level.exit.z + 0.6 })
  )
    return 'Rückwand des Ausgangs'
  if (bounds.bottom < 1.8 && ctx.keep.some((k) => intersects(k, bounds) || (collider && intersects(k, collider))))
    return 'Durchgang, Start oder Ziel versperrt'
  if (
    (rule.surface === 'wall' || rule.surface === 'pipe') &&
    !ctx.edges.some(
      (e) =>
        e.wall.id === mount &&
        eq(item.yaw, e.yaw) &&
        (Math.abs(Math.sin(e.yaw)) > 0.5
          ? eq(item.x, e.x) && Math.abs(bounds.z - e.z) * 2 + bounds.d <= e.span + tolerance
          : eq(item.z, e.z) && Math.abs(bounds.x - e.x) * 2 + bounds.w <= e.span + tolerance)
    )
  )
    return 'Wandkontakt / Normale'
  if (model === 'cooler' && !ctx.edges.some((e) =>
    e.span >= models.cooler.dimensions[0] && eq(item.yaw, e.yaw) && same(item, coolerAt(e))))
    return 'Wasserspender / Wandabstand oder Ausrichtung'
  if (model === 'speaker') {
    // Keep the speaker centred on an unbroken internal wall. The two
    // reveals beside a portal can disappear when the hall is opened up.
    const face = ctx.edges.find((e) => e.wall.id === mount)!
    const w = face.wall
    if (
      w.x <= 0 || w.x >= level.width || w.z <= 0 || w.z >= level.depth ||
      !eq(Math.max(w.w, w.d), w.w > w.d ? room.w : room.d) ||
      !same(item, face) || bounds.bottom < 4.8
    ) return 'Lautsprecherzeile / durchgehende Innenwand'
  }
  if (model === 'lockers') {
    const face = ctx.edges.find((e) => e.wall.id === mount)!
    if (!eq(face.wall.x, 0) || !eq(face.wall.d, room.d) || !same(item, face) ||
      !eq(item.yaw, half) || bounds.bottom < 0.15 - tolerance)
      return 'Schließfächer / durchgehende Westwand'
  }
  if (model === 'pumpsign') {
    const p = ctx.exits.find((p) => mount === 'lintel/' + p.a + '/' + p.b)
    const target = p && pumpSignAt(level, room, p)
    // The four longitudinal pipes have their axes 29 cm below the ceiling.
    if (!p || !target || !same(item, target) || !eq(item.y, target.y) || !eq(item.yaw, target.yaw) ||
      item.variant !== target.variant || models.pumpsign.dimensions[0] > Math.max(p.w, p.d) ||
      bounds.top > level.ceiling - 0.29 - 0.125 - 0.035 + tolerance)
      return 'Pumpenraumschild / Sturz, Rohrabstand oder Raumnummer'
  }
  if (model === 'pipesleeve') {
    const support = ctx.exits.map((p) => sleeveSupport(level, room, p)).find((v) => v?.mount === mount)
    if (
      !support ||
      !eq(item.z, support.z) ||
      !eq(item.y, support.y) ||
      !eq(item.yaw, support.yaw) ||
      !eq(Math.abs(item.x - room.x), 0.69) ||
      bounds.top > level.ceiling - 0.096 + tolerance ||
      bounds.d > 0.134 + tolerance
    ) return 'Rohrdurchführung / Sturz oder Rohrachse'
  }
  for (const other of existing) {
    if ((model === 'cooler' && other.item.model === 'pinboard') ||
      (model === 'pinboard' && other.item.model === 'cooler')) return 'Wasserspender im Pinnwandbereich'
    if (
      ((model === 'archivebox' && other.item.model === 'wallclock') ||
        (model === 'wallclock' && other.item.model === 'archivebox')) &&
      Math.hypot(item.x - other.item.x, item.z - other.item.z) < 1.17
    ) return 'Sichtabstand zwischen Kartons und Wanduhr'
    // A clear lid also keeps the sockets from obscuring gauges directly behind a crate.
    if (((model === 'cablereel' && rules[other.item.model].surface === 'wall') ||
      (other.item.model === 'cablereel' && rule.surface === 'wall')) && intersects(bounds, other.bounds, 0.8))
      return 'Kabeltrommel / Abstand zu Wandeinbauten'
    if (((model === 'timeclock' && other.item.model === 'coatrack') ||
      (model === 'coatrack' && other.item.model === 'timeclock')) && item.parent === other.item.parent)
      return 'Stechuhr und Garderobe an derselben Tür'
    if ((model === 'lockers' && other.item.model === 'kiosk') ||
      (model === 'kiosk' && other.item.model === 'lockers')) return 'Kiosk und Schließfächer im selben Raum'
    // Keep a clear front approach to the shop sign and loudspeaker array.
    const fitting = model === 'kiosk' || model === 'speaker' ? space :
      other.item.model === 'kiosk' || other.item.model === 'speaker' ? other : null
    const pillar = model === 'pillar' ? space : other.item.model === 'pillar' ? other : null
    if (fitting && pillar) {
      const { x, z, w, d } = fitting.bounds
      const b = pillar.bounds
      if (w > d ? 2 * Math.abs(x - b.x) < w + b.w : 2 * Math.abs(z - b.z) < d + b.d)
        return fitting.item.model === 'kiosk' ? 'Sichtachse Pressekiosk' : 'Sichtachse Lautsprecherzeile'
    }
    // The pedestal occupies a dedicated open bay under the worktop. The
    // valve connects directly to the pump flange inside its bounding box.
    // Keep the entire footprint of the pump clear of wall lanterns, including
    // a service allowance around its pressure gauge and handwheel.
    if (
      ((model === 'pump' && other.item.model === 'cage') || (model === 'cage' && other.item.model === 'pump')) &&
      intersects(bounds, other.bounds, 0.44)
    )
      return 'Wartungsabstand der Pumpenleuchte'
    // Both saddle and clamps encircle the same wall pipe. Their exact
    // registration is checked against the three connection anchors below.
    if (
      rule.surface === 'pipe' &&
      rules[other.item.model].surface === 'pipe' &&
      item.parent === other.item.parent &&
      model !== other.item.model
    )
      continue
    const child = item.parent === other.item.id ? item : other.item.parent === item.id ? other.item : null
    if (
      child &&
      ['pedestal', 'valve', 'workstation', 'phone', 'tasklamp', 'suitcase', 'mug', 'notepad',
        'pipeclamp', 'hosereel', 'cablereel', 'gatemic'].includes(child.model)
    )
      continue
    if (collides(use, other.bounds) || collides(bounds, other.use)) return 'Kollision mit ' + other.item.id
  }
}

function lamp(item: Instance, room: Room, seed: number): LightAnchor | undefined {
  const { x, y, z, model, id: mount } = item
  const variation = stream(seed, 'light/' + mount)()
  if (model === 'panel') {
    const warm = item.variant === 'warm'
    return {
      x,
      y: y + models.panel.anchors.light[1],
      z,
      mount,
      color: warm ? 0xffac55 : 0xadddff,
      power: warm ? 54 : 15 + Math.floor(variation * 9),
      range: warm ? 7.4 : 6.45,
      recessed: true,
    }
  }
  if (model === 'lightstrip')
    return {
      x,
      y,
      z,
      mount,
      color: 0xbcdeff,
      power: (room.landmark ? 60 : 40) + Math.floor(variation * 9),
      range: 13.5,
    }
  if (model === 'cage')
    return {
      ...offset(item, 0, 0.34),
      y: y - 0.02,
      mount,
      color: 0xff983d,
      power: (room.landmark ? 39 : 24) + Math.floor(variation * 6),
      range: 6.45,
    }
  if (model === 'exit') return { x, y: 1.3, z: z + 0.27, mount, color: 0x68fff4, power: 10, range: 5 }
}

function hasCanopy(level: CampaignLevel, room: Room) {
  return (
    level.id === 'office' &&
    eq(room.x - room.w / 2, 0) &&
    level.walls.some((w) => w.surface === 'window' && eq(w.x, 0) && eq(w.z, room.z) && eq(w.d, room.d))
  )
}

function apron(level: CampaignLevel, id: 'tower' | 'tug' | 'airstairs') {
  const {
    width,
    depth,
    campaign: { rooms },
  } = level
  // Match the ground projections on the apron, including the classic terminal.
  const p = id === 'airstairs' ? airstairsMount(width, depth) :
    id === 'tower' ? { x: width + 39, y: -0.7, z: depth / 2 - 22 } :
      { x: width + 9.5, y: -0.7, z: depth / 2 + 6 }
  const room = rooms.find((r) => eq(r.x + r.w / 2, width) && Math.abs(r.z - p.z) <= r.d / 2)!
  return { ...p, yaw: 0, room: room.id }
}

// Divide the facade into evenly spaced groups of bays. Offset the mast by
// half the 2.5 m mullion pitch, so the lens sits in the middle of a pane.
function beaconAt(level: CampaignLevel, room: Room) {
  if (level.id !== 'airport' || !eq(room.x + room.w / 2, level.width)) return
  if (!level.walls.some((w) => w.surface === 'window' && eq(w.x, level.width) && eq(w.z, room.z))) return
  const bays = level.depth / room.d
  const count = Math.min(bays, 5, level.campaign.slot + 2)
  for (let i = 0; i < count; i++) {
    const bay = Math.floor(((i + 0.5) * bays) / count)
    if (eq(room.z, (bay + 0.5) * room.d))
      return { x: level.width + 0.49, y: -0.7, z: room.z + (i % 2 ? -1.25 : 1.25) }
  }
}

// The suitcase mesh already follows the slope of the trolley deck.
const luggageDeck = { z: 0.145, y: 0.262975 }
const tasklampAt = (desk: Instance) => offset(desk, 0, -0.215)
const ladderAt = (light: Instance) => ({ x: light.x, z: light.z - 1.36 })

// The folded lid ribs sit below the corner stacking pads (anchor 'lid').
const crateRibHeight = 1.0985
// Keep 18 cm of wall between the frame and the clock/card rack.
const clockOffset = (models.sidedoor.dimensions[0] + models.timeclock.dimensions[0]) / 2 + 0.18

// Leave 20 cm between the edge of the rail and the door frame.
const rackOffset = (models.sidedoor.dimensions[0] + models.coatrack.dimensions[0]) / 2 + 0.2

// Keep the service sides parallel. A unit is optional when both sides of
// the copier are occupied, even at the smallest allowed separation.
const shredderOffsets = [-1.1, 1.1, -0.93, 0.93, -1.25, 1.25, -1.4, 1.4]

function chargingArea(level: CampaignLevel, room: Room) {
  return room.zone === 'feature' || level.walls.some((w) => w.surface === 'window' && intersects(w, room))
}

// A 1.25 m texture repeat spans two ceiling tiles on each axis.
const tileHalf = 0.625 / 2

function coupledTrailer(tug: Instance) {
  const [x, y, z] = models.tug.anchors.hitch
  const [u, v, w] = models.trailer.anchors.hitch
  return { ...offset(tug, x - u, z - w), y: tug.y + y - v }
}

function failure(level: CampaignLevel, rule: string, inst: Point & { id: string | number; y?: number }) {
  return Error(
    level.campaign.id + ' / ' + rule + ' / ' + inst.id + ' (' + inst.x + ', ' + (inst.y ?? 0) + ', ' + inst.z + ')'
  )
}

export function furnish(
  level: CampaignLevel,
  hall: ReadonlySet<number> = new Set(),
  retained: ReadonlyMap<number, readonly Instance[]> = new Map()
) {
  const { campaign: c, seed, ceiling } = level
  c.inventory = inventory().hash
  c.rules = inventory().version
  c.instances = []
  c.lights = []
  level.obstacles = []
  const accents: { room: Room; score: number; items: Instance[] }[] = []
  const details: typeof accents = []
  const vents: typeof accents = []
  const boxes: typeof accents = []
  const speakers: typeof accents = []
  const decor: typeof accents = []
  const wallDecor: typeof accents = []
  const fittings: typeof accents = []
  const accessories: typeof accents = []
  const utilities: typeof accents = []
  const benches: { seat: Instance; score: number }[] = []
  const centre = [...hall].reduce((point, id) => ({
    x: point.x + c.rooms[id].x / hall.size,
    z: point.z + c.rooms[id].z / hall.size,
  }), { x: 0, z: 0 })
  for (const room of c.rooms) {
    const { id, zone, landmark } = room
    const previous = retained.get(id)
    const ctx = context(level, room),
      placed: Space[] = []
    const chance = (s: string) => stream(seed, 'furniture/' + id + '/' + s)()
    const make = (
      key: string,
      model: ModelId,
      p: Point,
      y: number,
      yaw: number,
      mount: string,
      parent?: string,
      variant?: string
    ): Instance => {
      const role = roleOf(model)
      const choice = resolveAsset(role, model)
      if (choice.origin !== 'blender') throw failure(level, 'Pflichtmodell ' + role, room)
      return {
        id: id + '/' + key,
        room: id,
        role,
        ...choice,
        lods: [...choice.lods],
        x: p.x,
        y,
        z: p.z,
        yaw,
        scale: 1,
        mount,
        ...(variant && { variant }),
        ...(parent && { parent }),
      }
    }
    function accept(group: Instance[]) {
      const temp = [...placed]
      for (const i of group) {
        const s = occupied(i)
        if (issue(level, room, ctx, s, temp)) return false
        temp.push(s)
      }
      for (const s of temp.slice(placed.length)) placed.push(s)
      return true
    }
    const floor = 'floor/' + id,
      roof = 'ceiling/' + id
    if (id === c.goal) accept([make('exit', 'exit', level.exit, 0, 0, 'threshold/' + id)])
    if (hasCanopy(level, room)) {
      const p = { x: -3.8 - chance('fan/x') * 2.6, z: room.z + (chance('fan/z') - 0.5) * 3.6 }
      accept([make('fan', 'vent', p, canopy.y, 0, 'canopy/' + id)])
    }
    if (level.id === 'airport') {
      const marker = beaconAt(level, room)
      if (marker) accept([make('beacon', 'beacon', marker, marker.y, 0, 'apron')])
      for (const model of ['tower', 'tug', 'airstairs'] as const) {
        const p = apron(level, model)
        if (p.room !== id) continue
        const base = make(model, model, p, p.y, p.yaw, 'apron')
        const group = [base]
        if (model === 'tug') {
          const t = coupledTrailer(base)
          group.push(make('trailer', 'trailer', t, t.y, base.yaw, 'apron', base.id))
        }
        accept(group)
      }
    }

    // Test a finite, deterministically ranked set of supports. A furniture
    // group is only committed when *all* its contacts and clearances fit.
    function fit(model: ModelId, key: string = model, required = false, skipYaw?: number) {
      const rule = rules[model],
        meta = models[model]
      const width = model === 'hosefeed' ? 1.94 : meta.dimensions[0]
      const rack = ctx.edges
        .filter((e) => e.span >= width && e.yaw !== skipYaw)
        .map((e) => {
          // A warm pool on a reveal precedes the choice. Never mark the
          // solution itself: all junction and feature entrances qualify.
          const approach =
            (model === 'cage' || model === 'hosefeed') && ctx.guides.length
              ? Math.min(...ctx.guides.map((g) => Math.hypot(g.x - e.x, g.z - e.z)))
              : 0
          const random =
            model === 'cage'
              ? stream(seed, 'light/' + id + '/' + key + '/' + e.wall.id)()
              : chance(key + '/' + e.wall.id)
          return { e, score: random + approach }
        })
        .sort((a, b) => a.score - b.score)
      for (const { e } of rack) {
        const shift = (e.span - width) / 2
        for (const u of [0, shift, -shift]) {
          const wall = rule.surface === 'wall'
          const gap = model === 'counter' ? 1.04 : model === 'pillar' ? 1.1 : level.id === 'tunnels' ? 0.28 : 0.13
          const p = offset(e, u, wall ? 0 : gap - meta.min[2])
          const yaw = e.yaw
          const i = make(
            key,
            model,
            p,
            rule.height ?? 0,
            yaw,
            wall ? e.wall.id : floor,
            undefined,
            model === 'departure' ? (id % 2 ? 'A' : 'B') : undefined
          )
          const group = [i]
          if (model === 'hosefeed') {
            const [x, y, z] = models.hosereel.anchors.inlet
            const [u, h, v] = meta.anchors.inlet
            group.push(make('reel', 'hosereel', offset(i, u - x, v - z), i.y + h - y, yaw, e.wall.id, i.id))
            for (const clamp of ['clampL', 'clampR']) {
              const [a, b, c] = meta.anchors[clamp]
              group.push(
                make(
                  clamp,
                  'pipeclamp',
                  offset(i, a, c - models.pipeclamp.anchors.pipe[2]),
                  i.y + b,
                  yaw,
                  e.wall.id,
                  i.id
                )
              )
            }
            // The hosereel shader expects the lamp one metre left of its hub.
            group.push(make('reelLight', 'cage', offset(i, u - x - 1, 0), rules.cage.height!, yaw, e.wall.id))
          }
          if (model === 'pump') {
            const [x, y, z] = meta.anchors.valve
            group.push(make(key + '/valve', 'valve', offset(i, x, z), y, yaw, i.id, i.id))
          }
          if (model === 'desk')
            for (const s of [-1, 1]) {
              const side = key + '/' + (s === -1 ? 'L' : 'R')
              const [x, y, z] = meta.anchors[s === -1 ? 'left' : 'right']
              group.push(make(side + '/station', 'workstation', offset(i, x, z), y, yaw, i.id, i.id))
              group.push(make(side + '/pedestal', 'pedestal', offset(i, s * 1.16, 0.06), 0, yaw, floor, i.id))
              group.push(make(side + '/chair', 'chair', offset(i, x, 1.08), 0, yaw + Math.PI, floor, i.id))
              const prop = chance(side) > 0.5 ? 'notepad' : 'mug'
              group.push(make(side + '/' + prop, prop, offset(i, x + 0.51 * s, 0.15), y, yaw, i.id, i.id))
            }
          if (model === 'counter') {
            const mic = gatemicMount(i)
            group.push(
              make(key + '/mic', 'gatemic', mic, mic.y, yaw, i.id, i.id),
              make(
                key + '/gate',
                'gateplate',
                offset(e, u, 0),
                rules.gateplate.height!,
                yaw,
                e.wall.id,
                undefined,
                'B' + (2 + c.rooms.filter((r) => r.id < id && r.landmark).length)
              )
            )
          }
          if (accept(group)) return i
        }
      }
      if (required) throw failure(level, 'Pflichtobjekt ' + model + ' ohne Montageplatz', room)
    }

    const fixture = (model: 'panel' | 'lightstrip', u: number, v: number, warm = false) => {
      const p = { x: room.x + u, z: room.z + v }
      const y = ceiling - models[model].max[1]
      if (!accept([make('light/' + u + '/' + v, model, p, y, 0, roof, undefined, warm ? 'warm' : undefined)]))
        throw failure(level, 'Deckenraster ' + model, room)
    }
    if (level.id === 'office') {
      const copier = landmark ? fit('copier', 'copier', true) : undefined
      const grid = zone === 'start' || zone === 'junction' || !!landmark || chance('grid') < 0.32
      if (grid) {
        for (const u of [-1.5, 1.5]) for (const v of [-1.5, 1.5]) fixture('panel', u, v, !!landmark)
      } else for (const v of [-1.5, 1.5]) fixture('panel', 0, v)
      if (zone !== 'exit') {
        if (!landmark && (zone === 'start' || chance('desk') < 0.65)) fit('desk')
        if (landmark || chance('cabinet') < 0.69) fit('cabinet')
        if (landmark || chance('clock') < 0.23) fit('wallclock')
        if (landmark) fit('tray')
        if (chance('door') < 0.48) fit('sidedoor')
        if (chance('plant') < 0.72) fit(chance('pot') < 0.5 ? 'plant' : 'plant_b')
        if (copier) {
          for (const dx of shredderOffsets) {
            const p = offset(copier, dx, 0)
            if (accept([make('shredder', 'shredder', p, 0, copier.yaw, floor, copier.id)])) break
          }
        }
      }
    } else if (level.id === 'airport') {
      if (landmark) fit('counter', 'counter', true)
      for (const u of [-2.5, 2.5]) for (const v of [-2.5, 2.5]) fixture('lightstrip', u, v)
      const waiting = hall.has(id)
      if (waiting) {
        // The seating islands share one reference point for all four bays.
        // Leave the central cross and every door-to-room axis walkable.
        const sx = Math.sign(room.x - centre.x), sz = Math.sign(room.z - centre.z)
        const apronSide = centre.x + room.w === level.width
        const seat = { x: centre.x + sx * 2.55, z: centre.z + sz * 2.55 }
        const yaw = apronSide ? sx * half : sz > 0 ? 0 : Math.PI
        if (!accept([make('island', 'bench', seat, 0, yaw, floor)]))
          throw failure(level, 'Sitzgruppe der Abflughalle', room)
        if (sx === sz) {
          // Offset the capitals from the overhead strip lights.
          const support = { x: centre.x + sx * 7.15, z: centre.z + sz * 3.65 }
          accept([make('pillar', 'pillar', support, 0, 0, floor)])
        }
      }
      if (zone !== 'exit') {
        if (landmark || zone === 'start' || (waiting && room.x < centre.x) || chance('display') < 0.25) fit('departure')
        if (landmark || chance('sizer') < 0.12) fit('sizer')
        fit('bench')
        if (!waiting && chance('second') < 0.71) fit('bench', 'bench2')
        if (!waiting && chance('pillar') < 0.55) fit('pillar')
        if (chance('cart') < 0.47) fit('cart')
      }
    } else {
      if (!accept([make('traverse', 'traverse', room, ceiling, 0, roof)]))
        throw failure(level, 'Rohrtraverse', room)
      for (const p of ctx.exits) {
        const sign = pumpSignAt(level, room, p)
        if (!sign) continue
        const plate = make('pumpsign/' + sign.variant, 'pumpsign', sign, sign.y, sign.yaw,
          sign.mount, undefined, sign.variant)
        if (!accept([plate])) throw failure(level, 'Pumpenraumschild', plate)
      }
      if (landmark) fit('pump', 'pump', true)
      const feed =
        zone !== 'exit' && (zone === 'start' || landmark || chance('feed') < 0.14) ? fit('hosefeed') : undefined
      const light = feed ?? fit('cage', 'cage', true)!
      if (zone === 'junction' || landmark || zone === 'start' || chance('second') < 0.5)
        fit('cage', 'cage2', false, light.yaw)
      if (zone !== 'exit') {
        if (landmark || zone === 'start' || chance('pump') < 0.17) fit('pump', 'pump2')
        if (landmark || chance('control') < 0.38) fit('controller')
        if (chance('crate') < 0.54) fit('crate')
      }
    }
    // Rank optional details after furnishing. They never displace a light,
    // an obstacle or a working area. Selection uses local connections only.
    if (level.id === 'airport' && chargingArea(level, room)) {
      // Prefer the seat closest to the apron in a window bay. Reserve one
      // console per gate first, then distribute the rest along the glass.
      const seat = placed.filter((s) => s.item.model === 'bench').sort((a, b) => b.item.x - a.item.x)[0]?.item
      if (seat && (!previous || previous.some((i) => i.model === 'chargebench')))
        benches.push({ seat, score: previous ? Infinity : (landmark ? 2 : 0) + chance('chargebench') })
    }
    const neighbours = ctx.exits.map((p) => c.rooms[p.a === id ? p.b : p.a])
    const score = (zone === 'start' ? 8 : zone === 'junction' ? 2 : 0) +
      (neighbours.some((r) => r.landmark) ? 2 : 0) +
      (neighbours.some((r) => r.zone === 'start') ? 3 : 0)
    const candidates = level.id === 'office'
      ? [['pinboard', accents], ['phone', details], ['ceilingvent', vents]] as const
      : level.id === 'airport'
        ? [['kiosk', accents], ['speaker', speakers]] as const
        : [['pipesleeve', accents], ['grille', details], ['junctionbox', boxes]] as const
    for (const [model, pool] of candidates) {
      if (!rules[model].zones.includes(zone)) continue
      // Re-ranking after a new junction appears must not displace fittings
      // in the rooms protected by the first pass.
      if ((model === 'kiosk' || model === 'speaker') && previous) {
        const fixed = previous.find((i) => i.model === model)
        if (fixed) pool.push({ room, items: [fixed], score: Infinity })
        continue
      }
      const offer = (items: Instance[], weight: number) => {
        if (items.every((i) => !issue(level, room, ctx, occupied(i), placed))) {
          pool.push({ room, items, score: score + weight + chance(model + '/' + items[0].mount) })
        }
      }
      if (model === 'ceilingvent') {
        // Use the nearest whole tile in one of four quadrants, between
        // the light panels. Every copy room takes priority over junctions.
        const p = {
          x: room.x + (chance('vent/x') < 0.5 ? -tileHalf : tileHalf),
          z: room.z + (chance('vent/z') < 0.5 ? -tileHalf : tileHalf),
        }
        offer([make(model, model, p, ceiling, 0, roof)], landmark ? 10 : 0)
      } else if (model === 'phone') {
        // The middle strip between the two keyboards is shared by both seats.
        const desk = placed.find((s) => s.item.model === 'desk')?.item
        if (!desk) continue
        const y = desk.y + models.desk.anchors.tabletop[1]
        offer([make(model, model, offset(desk, 0, 0.12), y, desk.yaw, desk.id, desk.id)], 0)
      } else if (model === 'pipesleeve') {
        for (const p of ctx.exits) {
          const support = sleeveSupport(level, room, p)
          if (!support) continue
          const { z, y, yaw, mount } = support
          const items = [-1, 1].map((s) =>
            make('sleeve/' + s, model, { x: room.x + s * 0.69, z }, y, yaw, mount)
          )
          offer(items, p.z < room.z ? 0.25 : 0)
        }
      } else {
        for (const e of ctx.edges) {
          if (e.span < models[model].dimensions[0]) continue
          const opposite = ctx.exits.some((p) => eq(e.wall.x + p.x, 2 * room.x) && eq(e.wall.z + p.z, 2 * room.z))
          const item = make(model, model, e, rules[model].height!, e.yaw, e.wall.id)
          if (model === 'speaker') {
            // Favour a clear approach from the opposite bay. Give the
            // large waiting hall first choice, without using the route.
            offer([item], (hall.has(id) ? 12 : 0) + (opposite ? 2 : 0))
          } else if (model === 'junctionbox') {
            // Light the front from the side. Leave short door reveals bare.
            if (e.span < 2) continue
            const lit = placed.some(({ item: l }) =>
              l.model === 'cage' && l.mount !== e.wall.id && Math.hypot(l.x - e.x, l.z - e.z) < 3.6)
            offer([item], (lit ? 3 : 0) + (opposite ? 1 : 0))
          } else if (opposite) {
            const bare = placed.every(({ item }) => item.model === 'panel' || item.model === 'lightstrip')
            offer([item], model === 'grille' ? (e.wall.w < e.wall.d ? 1 : 0) : bare ? 2 : 0)
          }
        }
      }
    }
    // Use existing supports. Rank these last so that a new decoration can
    // never move a seat, fixture, cabinet or optional wall fitting.
    const distance = Math.hypot(room.x - level.start.x, room.z - level.start.z) / room.w
    if (level.id === 'airport' && rules.lockers.zones.includes(zone)) {
      const wall = ctx.edges.find((e) => eq(e.wall.x, 0) && eq(e.wall.d, room.d))
      if (wall) {
        const bank = make('lockers', 'lockers', wall, rules.lockers.height!, wall.yaw, wall.wall.id)
        wallDecor.push({ room, items: [bank], score: -distance })
      }
    }
    if (level.id === 'office' && zone === 'junction') {
      // Prefer quiet junctions on the approach from spawn and short wall
      // sections next to a doorway. Rank before choosing one per floor.
      const nearStart = ctx.exits.some((p) => p.a === c.spawn || p.b === c.spawn)
      const furniture = placed.filter(({ item }) => !item.parent && ['floor', 'wall'].includes(rules[item.model].surface))
      const weight = (nearStart ? 6 : 0) - 2 * furniture.length -
        (furniture.some(({ item }) => item.model === 'wallclock') ? 3 : 0)
      for (const e of ctx.edges) {
        const p = coolerAt(e)
        const cooler = make('cooler', 'cooler', p, 0, e.yaw, floor)
        const space = Math.min(room.w, ...furniture.map(({ item }) => Math.hypot(item.x - p.x, item.z - p.z)))
        const approach = Math.hypot(level.start.x - p.x, level.start.z - p.z)
        const score = weight + Number(e.span < room.w / 2) + (space - approach * 0.1) / room.w
        utilities.push({ room, items: [cooler], score })
      }
    }
    for (const { item } of placed) {
      if (item.model === 'traverse' && zone === 'passage') {
        const p = bellowsAt(item)
        const joint = make('bellows', 'bellows', p, p.y, item.yaw, item.id + '/pipe4', item.id)
        // Side lighting brings out the convolutions in an otherwise bare passage.
        const lights = placed.filter((s) => s.item.model === 'cage')
        const lit = lights.filter(({ item }) => Math.hypot(item.x - p.x, item.z - p.z) < 2.4)
        const straight = ctx.exits.length === 2 && ctx.exits.every((exit) => eq(exit.x, room.x))
        const rim = lights.some(({ item }) => item.x > p.x && item.z > room.z)
        const weight = lights.length + lit.length + (straight ? 2 : 0) + (rim ? 2 : 0) -
          (placed.length - lights.length - 1)
        utilities.push({ room, items: [joint], score: weight + chance('bellows') })
      } else if (item.model === 'desk') {
        const y = item.y + models.desk.anchors.tabletop[1]
        const light = make('tasklamp', 'tasklamp', tasklampAt(item), y, item.yaw, item.id, item.id)
        const window = level.walls.some((w) => w.surface === 'window' && intersects(w, room))
        fittings.push({ room, items: [light], score: (window ? 6 : 0) - distance + chance('tasklamp') })
      } else if (item.model === 'cart' && hall.has(id)) {
        const luggage = make('suitcase', 'suitcase', offset(item, 0, luggageDeck.z),
          item.y + luggageDeck.y, item.yaw, item.id, item.id)
        // Prefer visible junctions on the apron side of the seating islands.
        fittings.push({ room, items: [luggage], score: Number(zone === 'junction') + item.x / level.width })
      } else if (item.model === 'cage' && eq(item.z, room.z)) {
        const ladder = make('ladder', 'ladder', ladderAt(item), rules.ladder.height!, item.yaw, item.mount, item.id)
        const lamps = placed.filter((p) => p.item.model === 'cage').length
        fittings.push({ room, items: [ladder], score: ctx.exits.length + lamps })
      } else if (item.model === 'sidedoor') {
        // Prefer a quiet window bay near the start, on the side nearer the glazing.
        const window = level.walls.some((w) => w.surface === 'window' && intersects(w, room))
        for (const side of [-1, 1]) {
          const pos = offset(item, side * rackOffset, 0)
          const rack = make('coatrack', 'coatrack', pos, rules.coatrack.height!, item.yaw, item.mount, item.id)
          const weight = (window ? 6 : 0) + (zone === 'alcove' ? 3 : 0) - distance - pos.x / level.width
          wallDecor.push({ room, items: [rack], score: weight })
          // Prefer the side opposite the handle and an alcove near the entrance.
          const clock = make('timeclock', 'timeclock', offset(item, side * clockOffset, 0),
            rules.timeclock.height!, item.yaw, item.mount, item.id)
          accessories.push({ room, items: [clock], score: (zone === 'alcove' ? 4 : 0) - distance + side * 0.25 })
        }
      } else if (item.model === 'crate') {
        const reel = make('cablereel', 'cablereel', item, item.y + crateRibHeight, item.yaw, item.id, item.id)
        // Break up repeated corridor bends with an isolated, side-lit reel.
        const bend = zone === 'passage' && ctx.exits.some((p) => eq(p.x, room.x)) &&
          ctx.exits.some((p) => eq(p.z, room.z))
        const quiet = neighbours.every((r) => r.zone === 'passage') &&
          placed.every((p) => ['traverse', 'cage', 'crate', 'controller'].includes(p.item.model))
        const lamps = placed.filter((p) => p.item.model === 'cage')
        const lit = lamps.some(({ item: light }) => {
          const dx = light.x - item.x, dz = light.z - item.z
          const side = dx * Math.cos(item.yaw) - dz * Math.sin(item.yaw)
          const distance = Math.hypot(dx, dz)
          return Math.abs(side) > 0.8 && distance > 1.6 && distance < 3.75
        })
        const weight = (bend ? 4 : 0) + (quiet ? 2 : 0) + (lit ? 2 : 0) + Number(lamps.length === 1)
        accessories.push({ room, items: [reel], score: weight + chance('cablereel') })
      } else if (item.model === 'cabinet') {
        const box = make('archivebox', 'archivebox', archiveMount(item), occupied(item).bounds.top,
          item.yaw, item.id, item.id)
        decor.push({ room, items: [box], score: (landmark ? 12 : score) + chance('archivebox') })
      } else if (item.id === id + '/island' && room.x < centre.x && room.z < centre.z) {
        const clock = make('flipclock', 'flipclock', { x: item.x, z: room.z }, ceiling, 0, roof)
        decor.push({ room, items: [clock], score: 0 })
      } else if (item.model === 'pump' && landmark && item.id === id + '/pump') {
        const hoist = make('hoist', 'hoist', item, ceiling, item.yaw, roof, item.id)
        // For a head-on view, prefer a motor with a nearby lamp. For
        // oblique views down a straight passage keep the silhouette clear.
        const opposite = ctx.exits.some((p) => eq(p.z, room.z) && (p.x - room.x) * (item.x - room.x) < 0)
        const single = !placed.some((s) => s.item.model === 'pump' && s.item !== item)
        const lit = placed.some(({ item: light }) =>
          light.model === 'cage' && Math.hypot(light.x - item.x, light.z - item.z) < room.w / 2)
        decor.push({ room, items: [hoist], score: (opposite ? 2 + Number(lit) : Number(single)) + chance('hoist') })
      }
    }
    for (const { item, collider } of placed) {
      c.instances.push(item)
      if (collider) level.obstacles.push(collider)
      const light = lamp(item, room, seed)
      if (light) c.lights.push(light)
    }
  }
  const limit = level.id === 'tunnels' ? 2 * (c.slot + 1) : Math.min(level.id === 'airport' ? 3 : 4, c.slot + 1)
  function distribute(pool: typeof accents, budget: number, spacing = 2) {
    const selected: Room[] = []
    for (const { room, items } of pool.sort((a, b) => b.score - a.score)) {
      if (selected.length >= budget) break
      if (selected.some((r) => Math.hypot(room.x - r.x, room.z - r.z) < spacing * room.w)) continue
      c.instances.push(...items)
      selected.push(room)
    }
    return selected
  }
  distribute(accents, limit)
  distribute(speakers, c.slot + 1)
  const furnished = distribute(details, c.slot + 2)
  distribute(vents, 2 * c.slot + 2, 1)
  // Avoid placing both a grille and a conduit assembly on the same bay.
  distribute(boxes.filter(({ room }) => !furnished.includes(room)), c.slot + 3)
  for (const { seat } of benches.sort((a, b) => b.score - a.score).slice(0, 2 * c.slot + 4)) {
    seat.model = 'chargebench'
    seat.lods = [seat.model]
  }
  if (decor.length || wallDecor.length || fittings.length || accessories.length || utilities.length) {
    const index = new Map(c.instances.map((i) => [i.id, i]))
    const byRoom = c.rooms.map(() => [] as Instance[])
    for (const i of c.instances) byRoom[i.room].push(i)
    const free = ({ room, items: [item] }: (typeof decor)[number]) => {
      // Preserve bare stretches of wall for the ladder, including the space around its hatch.
      if (item.model === 'ladder' && byRoom[room.id].some((i) => i.model !== 'cage' && i.model !== 'traverse'))
        return false
      const s = occupied(item)
      return !checkMount(level, room, s, index) &&
        !issue(level, room, context(level, room), s, byRoom[room.id].map(occupied))
    }
    const finish = (pool: typeof decor, budget: number) => {
      const start = c.instances.length
      distribute(pool.filter(free), budget)
      for (const i of c.instances.slice(start)) {
        byRoom[i.room].push(i)
        index.set(i.id, i)
        const { collider } = occupied(i)
        if (collider) level.obstacles.push(collider)
      }
    }
    finish(decor, level.id === 'office' ? c.slot + 2 : 1)
    finish(wallDecor, 1)
    finish(fittings, level.id === 'office' ? c.slot + 1 : 1)
    if (level.id === 'tunnels') {
      // The room on the other side of a bend may have been furnished later.
      // Prefer maintenance work near a pump without crowding the pump itself.
      const pumps = new Set(c.instances.filter((i) => i.model === 'pump').map((i) => i.room))
      for (const candidate of accessories) {
        const { id } = candidate.room
        if (c.portals.some((p) => (p.a === id && pumps.has(p.b)) || (p.b === id && pumps.has(p.a))))
          candidate.score += 1
      }
    }
    finish(accessories, level.id === 'office' ? 1 : Math.min(3, c.slot + 1))
    finish(utilities, level.id === 'tunnels' ? c.slot + 1 : 1)
  }
}

const same = (a: Point, b: Point) => eq(a.x, b.x) && eq(a.z, b.z)
function checkMount(level: CampaignLevel, room: Room, s: Space, index: Map<string, Instance>) {
  const { item: i, bounds } = s,
    { model, mount, yaw } = i
  const meta = models[model],
    rule = rules[model]
  const parent = i.parent && index.get(i.parent)
  const zone = rule.surface === 'apron' ? 'apron' : rule.surface === 'roof' ? 'canopy' : room.zone
  if (!rule.themes.includes(level.id) || !rule.zones.includes(zone)) return 'Thema / Zone'
  if (rule.height !== undefined && !eq(rule.height, i.y)) return 'Montagehöhe'
  if (rule.requires ? !parent || parent.model !== rule.requires || parent.room !== room.id : !!i.parent)
    return 'Ungültige Objektgruppe'
  if (rule.surface === 'roof') {
    // Leave space for the two pipes against the facade and the antenna bases on the outer edge.
    const bay = { x: -canopy.width / 2, z: room.z, w: canopy.width - 5, d: room.d }
    if (
      !hasCanopy(level, room) ||
      mount !== 'canopy/' + room.id ||
      !eq(bounds.bottom, canopy.y) ||
      !eq(yaw, 0) ||
      !within(bounds, bay, 0.1)
    )
      return 'Vordach'
  }
  if (model === 'beacon') {
    const p = beaconAt(level, room)
    if (!p || mount !== 'apron' || !same(i, p) || !eq(bounds.bottom, p.y) || !eq(yaw, 0))
      return 'Markierungsleuchte am Fenster'
  } else if (model === 'trailer') {
    if (!parent || mount !== 'apron' || !eq(bounds.bottom, -0.7)) return 'Vorfeld'
    const p = coupledTrailer(parent)
    if (!same(i, p) || !eq(i.y, p.y) || !eq(yaw, parent.yaw)) return 'Anhängerkupplung'
  } else if (model === 'tower' || model === 'tug' || model === 'airstairs') {
    const p = apron(level, model)
    if (mount !== 'apron' || !same(i, p) || !eq(i.y, p.y) || !eq(yaw, p.yaw) || i.room !== p.room) return 'Vorfeld'
  }
  if (rule.surface === 'floor') {
    if (mount !== 'floor/' + i.room || !eq(i.y, 0) || !eq(bounds.bottom, 0)) return 'Bodenkontakt'
    if (model === 'chargebench' && !chargingArea(level, room)) return 'Ladebank außerhalb von Gate oder Fensterfront'
    if (model === 'pillar' && !eq(bounds.top, level.ceiling)) return 'Kapitell'
    if (!parent && !['plant', 'plant_b', 'pillar'].includes(model)) {
      // The service side of floor furniture faces the interior of its room.
      const forward = offset(i, 0, 1)
      if ((forward.x - i.x) * (room.x - i.x) + (forward.z - i.z) * (room.z - i.z) <= 0)
        return 'Arbeits- oder Leseseite'
    }
  }
  if (rule.surface === 'ceiling') {
    if (mount !== 'ceiling/' + i.room || !eq(bounds.top, level.ceiling) || (model !== 'hoist' && !eq(yaw, 0)))
      return 'Deckenkontakt'
    if (model === 'flipclock') {
      const seat = index.get(room.id + '/island')
      if (!seat || seat.role !== 'bench' || seat.room !== i.room || seat.x <= room.x || seat.z <= room.z ||
        !eq(i.x, seat.x) || !eq(i.z, room.z) || bounds.bottom < 3.64 - tolerance)
        return 'Fallblattuhr / nordwestliche Sitzinsel'
    }
    const dx = Math.abs(i.x - room.x),
      dz = Math.abs(i.z - room.z)
    if (
      model === 'panel' &&
      ((!eq(dx, 1.5) && !eq(dx, 0)) || !eq(dz, 1.5) || i.variant !== (room.landmark ? 'warm' : undefined))
    )
      return 'Leuchtenraster'
    if (model === 'ceilingvent' && (!eq(dx, tileHalf) || !eq(dz, tileHalf))) return 'Lüftungsraster'
    if (model === 'lightstrip' && (!eq(dx, 2.5) || !eq(dz, 2.5))) return 'Lichtbandraster'
    if (
      model === 'traverse' &&
      (!same(i, room) ||
        [-0.875, -0.505, 0.505, 0.875].some((x, n) => {
          const [u, h, v] = meta.anchors['pipe' + (n + 1)]
          return !eq(u, x) || !eq(h, -0.29) || !eq(v, 0)
        }))
    )
      return 'Achse der Rohrtraverse'
  }
  if (model === 'exit') {
    const { exit, campaign: c } = level
    if (
      room.id !== c.goal ||
      !same(i, exit) ||
      !eq(i.y, 0) ||
      !eq(yaw, 0) ||
      mount !== 'threshold/' + i.room ||
      !eq(c.trigger.x, i.x) ||
      !eq(c.trigger.z + c.trigger.d / 2, i.z) ||
      !eq(c.trigger.w, 2.42) ||
      ![-1, 1].every((side) =>
        level.walls.some(
          (w) =>
            w.surface === 'upright' &&
            eq(w.x, exit.x + side * 1.31) &&
            eq(w.z + w.d / 2, exit.z + 0.15) &&
            eq(w.w, 0.2)
        )
      )
    )
      return 'Ausgangsportal'
  }
  if (!parent) return
  if (model === 'gatemic') {
    const p = gatemicMount(parent)
    if (mount !== parent.id || !same(i, p) || !eq(yaw, parent.yaw) || !eq(bounds.bottom, p.y) ||
      !within(bounds, occupied(parent).bounds, 0.015)) return 'Durchsagemikrofon / Thekenplatte'
  }
  if (model === 'bellows') {
    const p = bellowsAt(parent)
    if (mount !== parent.id + '/pipe4' || !same(i, p) || !eq(i.y, p.y) ||
      !eq(yaw, 0)) return 'Faltenbalg / Achse des Deckenrohrs'
  }
  if (model === 'suitcase' && (!index.has(room.id + '/island') || mount !== parent.id ||
    !eq(yaw, parent.yaw) || !eq(i.y, parent.y + luggageDeck.y) ||
    !same(i, offset(parent, 0, luggageDeck.z)) || !within(bounds, occupied(parent).bounds, 0.015)))
    return 'Kabinenkoffer / Wagenablage in der Abflughalle'
  if (model === 'ladder') {
    const wall = level.walls.find((w) => w.id === mount)
    if (!wall || !eq(wall.d, room.d) || mount !== parent.mount || !eq(parent.z, room.z) ||
      !eq(yaw, parent.yaw) || !same(i, ladderAt(parent)) || !eq(bounds.top, level.ceiling) ||
      Math.abs(bounds.x - room.x) - bounds.w / 2 < models.traverse.dimensions[0] / 2 + 0.025)
      return 'Steigleiter / Wand, Deckenanschluss oder Rohrfreiraum'
  }
  if (model === 'cablereel' && (mount !== parent.id || !same(i, parent) || !eq(yaw, parent.yaw) ||
    !eq(bounds.bottom, parent.y + crateRibHeight) || !within(bounds, occupied(parent).bounds, 0.015)))
    return 'Kabeltrommel / Auflage auf den Deckelsicken'
  if (model === 'timeclock' && (mount !== parent.mount || !eq(yaw, parent.yaw) ||
    ![-clockOffset, clockOffset].some((dx) => same(i, offset(parent, dx, 0)))))
    return 'Stechuhr / Abstand zur Nebentür'
  if (model === 'coatrack' && (mount !== parent.mount || !eq(yaw, parent.yaw) ||
    ![-rackOffset, rackOffset].some((dx) => same(i, offset(parent, dx, 0)))))
    return 'Garderobe / Abstand zur Nebentür'
  if (model === 'archivebox') {
    const top = occupied(parent).bounds
    if (mount !== parent.id || !eq(bounds.bottom, top.top) || !within(bounds, top, 0.015) ||
      !same(i, archiveMount(parent)) || !eq(yaw, parent.yaw)) return 'Archivkartons / Schrankdeckplatte'
  }
  if (model === 'hoist') {
    // The four continuous ceiling pipes follow the Z axis inside the traverse span.
    if (!same(i, parent) || !eq(yaw, parent.yaw) || !eq(Math.abs(Math.sin(yaw)), 1) ||
      Math.abs(bounds.x - room.x) - bounds.w / 2 < models.traverse.dimensions[0] / 2 + 0.025 ||
      bounds.bottom < 2.18 - tolerance || bounds.bottom < occupied(parent).bounds.top + 0.34 - tolerance)
      return 'Kettenzug / Pumpenachse und Rohrfreiraum'
  }
  if (model === 'shredder' &&
    (!eq(yaw, parent.yaw) || !shredderOffsets.some((dx) => same(i, offset(parent, dx, 0)))))
    return 'Aktenvernichter am Kopierer'
  if (rule.surface === 'pipe') {
    const [x, y, z] = meta.anchors[model === 'hosereel' ? 'inlet' : 'pipe']
    const anchors = model === 'hosereel' ? ['inlet'] : ['clampL', 'clampR']
    if (
      parent.mount !== mount ||
      !eq(yaw, parent.yaw) ||
      !anchors.some((id) => {
        const [a, b, c] = models.hosefeed.anchors[id]
        return same(offset(parent, a, c), offset(i, x, z)) && eq(i.y + y, parent.y + b)
      })
    )
      return 'Anschluss der Schlauchhaspel'
  }
  if (rule.surface === 'tabletop') {
    const desk = models[parent.model],
      height = desk.anchors.tabletop[1]
    if (
      mount !== parent.id ||
      !eq(bounds.bottom, parent.y + height) ||
      !within(bounds, occupied(parent).bounds, 0.015) ||
      !eq(yaw, parent.yaw)
    )
      return 'Tischkontakt'
    if (model === 'tasklamp' && !same(i, tasklampAt(parent))) return 'Gelenkleuchte am Doppeltisch'
    if (model === 'phone' && !same(i, offset(parent, 0, 0.12))) return 'Telefonplatz'
    if (
      model === 'workstation' &&
      !['left', 'right'].some((k) => {
        const [x, , z] = desk.anchors[k]
        return same(i, offset(parent, x, z))
      })
    )
      return 'Arbeitsplatz'
  }
  if (
    model === 'pedestal' &&
    (!eq(yaw, parent.yaw) || ![-1, 1].some((a) => same(i, offset(parent, a * 1.16, 0.06))))
  )
    return 'Rollcontainer unter Tisch'
  if (
    model === 'chair' &&
    (!eq(yaw, parent.yaw + Math.PI) || ![-1, 1].some((a) => same(i, offset(parent, a * 0.8, 1.08))))
  )
    return 'Stuhlausrichtung'
  if (model === 'valve') {
    if (
      mount !== parent.id ||
      !eq(yaw, parent.yaw) ||
      !['left', 'right'].every((id) => {
        const [a, b, c] = models.pump.anchors[id],
          [x, y, z] = meta.anchors[id]
        return same(offset(parent, a, c), offset(i, x, z)) && eq(i.y + y, parent.y + b) && eq(Math.abs(x), 0.4)
      })
    )
      return 'Ventilflansch'
  }
}

export function validateAssets(level: CampaignLevel) {
  const c = level.campaign,
    catalog = inventory()
  if (c.inventory !== catalog.hash || c.rules !== catalog.version)
    throw Error(c.id + ' / Asset-Katalog oder Regeln veraltet. Karten prüfen und neu exportieren.')
  const index = new Map<string, Instance>()
  const byRoom = c.rooms.map(() => [] as Instance[])
  const lights = new Map<string, LightAnchor>()
  for (const l of c.lights) {
    if (lights.has(l.mount)) throw failure(level, 'Doppelter Lichtanker', { ...l, id: l.mount })
    lights.set(l.mount, l)
  }
  for (const i of c.instances) {
    if (
      !Object.hasOwn(models, i.model) ||
      i.origin !== 'blender' ||
      roleOf(i.model) !== i.role ||
      i.lods?.length !== 1 ||
      i.lods[0] !== i.model
    )
      throw failure(level, 'GLB-Zuordnung / LOD', i)
    if (index.has(i.id) || !i.id || !byRoom[i.room]) throw failure(level, 'Instanz- oder Raum-ID', i)
    if (
      ![i.x, i.y, i.z, i.yaw].every(Number.isFinite) ||
      i.scale !== 1 ||
      !eq(i.yaw, Math.round(i.yaw / half) * half)
    )
      throw failure(level, 'Transform', i)
    index.set(i.id, i)
    byRoom[i.room].push(i)
  }
  const fixture = { office: 'panel', airport: 'lightstrip', tunnels: 'cage' }[level.id]
  const required = { office: 'copier', airport: 'counter', tunnels: 'pump' }[level.id]
  const colliders = new Map<string, Prop>()
  for (const room of c.rooms) {
    const ctx = context(level, room),
      placed: Space[] = []
    const objects = byRoom[room.id]
    const count = (model: string, parent?: string) =>
      objects.filter((o) => o.model === model && (!parent || o.parent === parent)).length
    const requireRole = (model: string) => {
      if (!count(model)) throw failure(level, 'Pflichtobjekt ' + model, room)
    }
    requireRole(fixture)
    if (level.id === 'tunnels') {
      requireRole('traverse')
      for (const portal of ctx.exits) {
        const sign = pumpSignAt(level, room, portal)
        if (sign && objects.filter((i) => i.model === 'pumpsign' && i.mount === sign.mount).length !== 1)
          throw failure(level, 'Pumpenraumschild je Zugang', room)
      }
    }
    if (room.id === c.goal) requireRole('exit')
    if (hasCanopy(level, room)) requireRole('vent')
    if (beaconAt(level, room)) requireRole('beacon')
    if (room.zone === 'feature') {
      requireRole(required)
      if (level.id === 'airport') requireRole('gateplate')
    }
    for (const i of objects) {
      const s = occupied(i)
      const error = issue(level, room, ctx, s, placed) ?? checkMount(level, room, s, index)
      if (error) throw failure(level, error, i)
      if (count(i.model) > rules[i.model].maxPerRoom) throw failure(level, 'Dichte', i)
      if (i.model === 'pipesleeve' && !objects.some((o) =>
        o.model === i.model && o.mount === i.mount && eq(o.x + i.x, 2 * room.x)
      )) throw failure(level, 'Unvollständige Rohrdurchführung', i)
      if (i.model === 'desk' && ['chair', 'workstation', 'pedestal'].some((k) => count(k, i.id) !== 2))
        throw failure(level, 'Unvollständiger Doppelarbeitsplatz', i)
      if (i.model === 'counter' && count('gatemic', i.id) !== 1) throw failure(level, 'Durchsagemikrofon fehlt', i)
      if (i.model === 'pump' && count('valve', i.id) !== 1) throw failure(level, 'Ventil fehlt', i)
      if (
        i.model === 'hosefeed' &&
        (count('hosereel', i.id) !== 1 ||
          count('pipeclamp', i.id) !== 2 ||
          !objects.some((o) => o.model === 'cage' && o.mount === i.mount && same(o, offset(i, -0.85, 0))))
      )
        throw failure(level, 'Unvollständige Schlauchstation', i)
      placed.push(s)
      if (s.collider) colliders.set(i.id, s.collider)
      const expected = lamp(i, room, level.seed),
        l = lights.get(i.id)
      if (expected) {
        if (
          !l ||
          !same(l, expected) ||
          !eq(l.y, expected.y) ||
          !eq(l.power, expected.power) ||
          l.color !== expected.color ||
          !eq(l.range, expected.range) ||
          l.recessed !== expected.recessed
        )
          throw failure(level, 'Lichtanker', i)
        lights.delete(i.id)
      }
    }
  }
  if (level.id === 'airport')
    for (const kind of ['tower', 'tug', 'trailer', 'airstairs']) {
      if (c.instances.filter((i) => i.model === kind).length !== 1) throw Error(c.id + ' / Vorfeld / ' + kind)
    }
  if (lights.size) {
    const [id, l] = [...lights][0]
    throw failure(level, 'Licht ohne Leuchte', { ...l, id })
  }
  let n = 0
  for (const i of c.instances) {
    const collider = colliders.get(i.id)
    if (!collider) continue
    const actual = level.obstacles[n++]
    if (
      !actual ||
      actual.kind !== collider.kind ||
      !same(actual, collider) ||
      !eq(actual.yaw, collider.yaw) ||
      !eq(actual.w, collider.w) ||
      !eq(actual.d, collider.d)
    )
      throw failure(level, 'Kollisionskörper', i)
  }
  if (n !== level.obstacles.length)
    throw failure(level, 'Ohne Modell', { id: 'Kollision/' + n, ...level.obstacles[n] })
}
