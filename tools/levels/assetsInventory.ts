import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import type { ModelId } from '../../src/campaign'
import type { Place } from '../../src/types'

type Contact = 'counter' | 'overheadPipe' | 'crate' | 'cart' | 'cabinet' | 'floor' | 'wall' | 'ceiling' | 'tabletop' | 'threshold' | 'apron' | 'pump' | 'roof' | 'pipe' | 'lintel'
type Meta = {
  source: string
  file: string
  min: number[]
  max: number[]
  dimensions: number[]
  materials: string[]
  anchors: Record<string, number[]>
  collision: Array<
    | { type: 'box'; size: number[]; center: number[] }
    | { type: 'cylinder'; radius: number; height: number; center: number[] }
  >
}

const dir = 'public/assets/models/'
const sourceDir = 'art/blender/generated/'
const manifest: { models: Record<ModelId, Meta>; up: string; front: string; units: string } = JSON.parse(
  readFileSync(dir + 'manifest.json', 'utf8')
)
export const models = manifest.models

const all: Place[] = ['office', 'airport', 'tunnels']
const indoor = ['start', 'exit', 'junction', 'alcove', 'passage', 'feature']
const furniture = indoor.filter((zone) => zone !== 'exit')
const apron = ['apron']
const canopy = ['canopy']
const classic = ['classic']

function rule(
  theme: Place | '*',
  surface: Contact,
  zones = furniture,
  maxPerRoom = 1,
  clearance = 0,
  height?: number,
  requires?: ModelId
) {
  const anchor: string = surface === 'apron' ? 'floor' : ['pipe', 'pump', 'lintel'].includes(surface) ? 'wall' : surface
  return {
    themes: theme === '*' ? all : [theme],
    surface,
    zones,
    anchor,
    maxPerRoom,
    clearance,
    height,
    requires,
    priority:
      zones === indoor || zones === apron || zones === canopy ? 'required' : requires ? 'group' : 'optional',
    orientation: surface === 'ceiling' ? '-Y' : surface === 'wall' || surface === 'lintel' ? '+Z' : '+Y',
  }
}

// The roll-back margin on the chair points to local −Z. Other margins protect
// the operator side (+Z). Model extents, contact points and hulls come from GLB.
export const rules: Record<ModelId, ReturnType<typeof rule>> = {
  desk: rule('office', 'floor', furniture, 2, 0.15),
  chair: rule('office', 'floor', furniture, 4, 0.58, 0, 'desk'),
  pedestal: rule('office', 'floor', furniture, 4, 0, 0, 'desk'),
  workstation: rule('office', 'tabletop', furniture, 4, 0, undefined, 'desk'),
  tasklamp: rule('office', 'tabletop', furniture, 1, 0, undefined, 'desk'),
  phone: rule('office', 'tabletop', furniture, 1, 0, undefined, 'desk'),
  mug: rule('office', 'tabletop', furniture, 4, 0, undefined, 'desk'),
  notepad: rule('office', 'tabletop', furniture, 4, 0, undefined, 'desk'),
  copier: rule('office', 'floor', ['feature'], 1, 0.95),
  shredder: rule('office', 'floor', ['feature'], 1, 0.55, 0, 'copier'),
  ceilingvent: rule('office', 'ceiling', ['feature', 'junction']),
  panel: rule('office', 'ceiling', indoor, 4),
  cabinet: rule('office', 'floor', furniture, 2, 0.68),
  archivebox: { ...rule('office', 'cabinet', furniture, 1, 0, undefined, 'cabinet'), anchor: 'base' },
  plant: rule('office', 'floor', furniture, 3),
  plant_b: rule('office', 'floor', furniture, 3),
  sidedoor: rule('office', 'wall', furniture, 1, 0.76, 0),
  cooler: rule('office', 'floor', ['junction'], 1, 0.7, 0),
  timeclock: rule('office', 'wall', furniture, 1, 0.68, 1.16, 'sidedoor'),
  coatrack: rule('office', 'wall', furniture, 1, 0.64, 0.85, 'sidedoor'),
  wallclock: rule('office', 'wall', furniture, 1, 0, 2.26),
  tray: rule('office', 'wall', furniture, 1, 0, 1.43),
  pinboard: rule('office', 'wall', ['junction', 'passage'], 1, 0.75, 1.52),
  partition: rule('office', 'floor', classic, 1, 0, 0, 'desk'),
  vent: rule('office', 'roof', canopy),
  chargebench: rule('airport', 'floor', furniture, 1, 0.76),
  bench: rule('airport', 'floor', furniture, 5, 0.76),
  suitcase: { ...rule('airport', 'cart', ['junction', 'passage'], 1, 0, undefined, 'cart'), anchor: 'base' },
  lockers: rule('airport', 'wall', ['junction', 'passage'], 1, 1.2, 1.245),
  kiosk: rule('airport', 'wall', ['junction', 'passage'], 1, 0.8, 1.725),
  speaker: rule('airport', 'wall', ['start', 'junction', 'passage', 'feature'], 1, 0, 5.1),
  flipclock: rule('airport', 'ceiling', ['junction', 'passage']),
  counter: rule('airport', 'floor', ['feature'], 1, 1),
  sizer: rule('airport', 'floor', furniture, 1, 0.75),
  cart: rule('airport', 'floor', furniture, 4, 0.44),
  pillar: rule('airport', 'floor', furniture, 2),
  gateplate: rule('airport', 'wall', ['feature'], 1, 0, 2.91),
  departure: rule('airport', 'wall', furniture, 1, 0, 2.91),
  sign: rule('airport', 'ceiling', classic),
  lightstrip: { ...rule('airport', 'ceiling', indoor, 4), anchor: 'mountL' },
  gatemic: { ...rule('airport', 'counter', ['feature'], 1, 0, undefined, 'counter'), anchor: 'base' },
  airstairs: rule('airport', 'apron', apron),
  tug: rule('airport', 'apron', apron),
  trailer: rule('airport', 'apron', apron, 1, 0, undefined, 'tug'),
  tower: rule('airport', 'apron', apron),
  beacon: rule('airport', 'apron', apron),
  pump: rule('tunnels', 'floor', furniture, 2, 0.78),
  hoist: rule('tunnels', 'ceiling', ['feature'], 1, 0, undefined, 'pump'),
  valve: rule('tunnels', 'pump', furniture, 2, 0, undefined, 'pump'),
  cage: rule('tunnels', 'wall', indoor, 3, 0, 2.11),
  cablereel: { ...rule('tunnels', 'crate', furniture, 1, 0, undefined, 'crate'), anchor: 'base' },
  crate: rule('tunnels', 'floor', furniture, 3, 0.35),
  junctionbox: rule('tunnels', 'wall', ['passage', 'junction', 'alcove'], 1, 0.5, 1.55),
  grille: rule('tunnels', 'wall', ['passage', 'junction', 'alcove'], 1, 0.3, 1.95),
  controller: rule('tunnels', 'wall', furniture, 1, 0, 1.77),
  drain: rule('tunnels', 'floor', classic),
  condensate: { ...rule('tunnels', 'ceiling', classic), anchor: 'inlet' },
  shaft: rule('tunnels', 'wall', classic),
  bellows: { ...rule('tunnels', 'overheadPipe', ['passage'], 1, 0, undefined, 'traverse'), anchor: 'axis', orientation: '+Z' },
  traverse: rule('tunnels', 'ceiling', indoor),
  ladder: rule('tunnels', 'wall', ['junction', 'passage'], 1, 0.75, 0.42, 'cage'),
  pumpsign: rule('tunnels', 'lintel', indoor, 4),
  pipesleeve: rule('tunnels', 'lintel', ['start', 'junction', 'passage'], 2),
  pipeclamp: rule('tunnels', 'pipe', furniture, 2, 0, 1.245, 'hosefeed'),
  upperclamp: rule('tunnels', 'wall', classic, 1, 0, 2.54),
  cornerguard: rule('tunnels', 'wall', classic),
  hosefeed: rule('tunnels', 'wall', furniture, 1, 0, 1.245),
  hosereel: rule('tunnels', 'pipe', furniture, 1, 0.6, 1.8, 'hosefeed'),
  exit: rule('*', 'threshold', ['exit']),
}

// Variants keep the gameplay hull and the role of the original furniture.
export function roleOf(id: ModelId) {
  if (id === 'plant_b') return 'plant'
  if (id === 'chargebench') return 'bench'
  return id
}
const ids = Object.keys(rules).sort() as ModelId[]
const proxies = [
  { role: 'desk', former: 'Schreibtisch aus Quadern', replacement: 'desk', allowed: false },
  { role: 'lightstrip', former: 'Leuchtbalken aus Quadern', replacement: 'lightstrip', allowed: false },
  {
    role: 'shell',
    allowed: true,
    reason: 'Grundrissabhängige Wände, Boden, Decken, Fenster, Technikdächer mit Antennen und Portalanschlüsse',
  },
  { role: 'pipeRun', allowed: true, reason: 'Variable Rohrstrecken an Wänden und auf Technikdächern' },
]

export function resolveAsset(role: string, preferred?: ModelId) {
  const family = ids.filter((id) => roleOf(id) === role)
  if (family.length) {
    const id = preferred ?? family[0]
    if (!family.includes(id) || !models[id]) throw Error('Ungültige GLB-Zuordnung ' + role + '/' + id)
    return { origin: 'blender', model: id, lods: [id] } as const
  }
  const proxy = proxies.find((p) => p.role === role && p.allowed)
  if (proxy && !preferred) return { origin: 'architecture', reason: proxy.reason } as const
  throw Error('Unbekannte Modellrolle ' + role)
}

type Gltf = {
  asset: { generator: string }
  nodes: Array<{ name: string; translation?: number[] }>
  materials: { name: string }[]
  meshes: Array<{ primitives: { attributes: { POSITION: number } }[] }>
  accessors: { min: number[]; max: number[] }[]
  extensionsUsed?: string[]
}

// The full mesh/normal/anchor tests live in tools/blender/check.mjs. Also
// inspect the actual GLB on every fresh catalog verification, including CI
// images that deliberately omit the editable source scenes.
export function inspectModel(id: ModelId, bytes: Buffer) {
  const m = models[id]
  const fail = (why: string) => {
    throw Error(id + '.glb · ' + why)
  }
  if (
    bytes.length < 20 ||
    bytes.toString('ascii', 0, 4) !== 'glTF' ||
    bytes.readUInt32LE(4) !== 2 ||
    bytes.readUInt32LE(8) !== bytes.length ||
    bytes.toString('ascii', 16, 20) !== 'JSON'
  )
    fail('Datei beschädigt')
  const g: Gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  if (!g.asset.generator.includes('Blender') || g.extensionsUsed?.includes('KHR_lights_punctual'))
    fail('Herkunft oder Licht')
  if (
    g.materials
      .map((a) => a.name)
      .sort()
      .join('/') !== m.materials.join('/')
  )
    fail('Materialslots')
  const vertices = g.meshes.flatMap((a) => a.primitives.map((p) => g.accessors[p.attributes.POSITION]))
  for (const [name, point] of Object.entries(m.anchors)) {
    const n = g.nodes.find((a) => a.name === 'anchor_' + name)
    if (!n || point.some((x, i) => Math.abs((n.translation?.[i] ?? 0) - x) > 0.00002)) fail('Anker ' + name)
  }
  for (let i = 0; i < 3; i++) {
    if (
      Math.abs(Math.min(...vertices.map((v) => v.min[i])) - m.min[i]) > 0.00002 ||
      Math.abs(Math.max(...vertices.map((v) => v.max[i])) - m.max[i]) > 0.00002 ||
      Math.abs(m.max[i] - m.min[i] - m.dimensions[i]) > 0.00002
    )
      fail('Abmessungen')
  }
  return createHash('sha256').update(bytes).digest('hex')
}

function scan() {
  const version = 12
  const verifySet = (actual: string[], label: string) => {
    if (JSON.stringify(actual.sort()) !== JSON.stringify(ids)) throw Error('Regelkatalog weicht ab von ' + label)
  }
  verifySet(Object.keys(models), 'Manifest')
  if (manifest.units !== 'm' || manifest.front !== '+Z' || manifest.up !== '+Y') throw Error('Maßsystem')
  for (const [folder, ext] of [
    [dir, '.glb'],
    [sourceDir, '.blend'],
  ]) {
    if (folder === sourceDir && !existsSync(folder)) continue
    verifySet(
      readdirSync(folder)
        .filter((n) => n.endsWith(ext))
        .map((n) => n.slice(0, -ext.length)),
      folder
    )
  }
  // Swapping the centre seat for a charging console must preserve every
  // previously checked contact, clearance and navigation obstacle.
  for (const key of ['min', 'max', 'collision'] as const) {
    if (JSON.stringify(models.chargebench[key]) !== JSON.stringify(models.bench[key]))
      throw Error('Ladebank weicht von der Bankgeometrie ab: ' + key)
  }
  const catalog = Object.fromEntries(
    ids.map((id) => {
      const m = models[id],
        rule = rules[id]
      if (
        m.file !== 'assets/models/' + id + '.glb' ||
        m.source !== sourceDir + id + '.blend' ||
        !m.anchors[rule.anchor]
      )
        throw Error('Ungültige Modellreferenz ' + id)
      return [
        id,
        {
          ...m,
          rule,
          origin: 'blender',
          front: manifest.front,
          role: roleOf(id),
          lods: [id],
          contact: m.anchors[rule.anchor],
          sha256: inspectModel(id, readFileSync('public/' + m.file)),
        },
      ]
    })
  )
  const hash = createHash('sha256')
    .update(JSON.stringify([version, catalog, proxies]))
    .digest('hex')
  return { version, hash, models: catalog, proxies }
}

let verified: ReturnType<typeof scan> | undefined
export function inventory(refresh = false) {
  if (!verified || refresh) verified = scan()
  return verified
}
