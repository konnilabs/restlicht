import { describe, expect, it } from 'vitest'
import type { CampaignLevel, Instance, ModelId } from '../src/campaign'
import type { Place } from '../src/types'
import { pose } from '../src/levels'
import { furnish, inventory, resolveAsset, validateAssets } from '../tools/levels/assets'
import { inspectModel } from '../tools/levels/assetsInventory'

// Independent of candidate selection. One straight wing with different uses,
// standard jambs and a long enough apron for the tower and coupled vehicles.
function wing(theme: Place) {
  const size = { office: 7.5, airport: 10, tunnels: 6 }[theme]
  const x = size / 2,
    depth = 6 * size
  const level: CampaignLevel = {
    id: theme,
    name: theme,
    time: '21:17',
    seed: 387291,
    version: 1,
    width: size,
    depth,
    ceiling: { office: 3.06, airport: 7.25, tunnels: 3.35 }[theme],
    start: pose(x, depth - x),
    exit: pose(x, 1.1),
    obstacles: [],
    walls: [],
    campaign: {
      id: theme + '-test',
      title: '',
      slot: 1,
      difficulty: '',
      revision: '',
      schema: 1,
      generator: 1,
      rules: 1,
      inventory: '',
      rooms: [],
      portals: [],
      spawn: 5,
      goal: 0,
      instances: [],
      lights: [],
      trigger: { x, z: 0.9, w: 2.42, d: 0.4 },
    },
  }
  for (let id = 0; id < 6; id++) {
    const z = (id + 0.5) * size
    const zone = ['exit', 'passage', 'feature', 'passage', 'passage', 'start'][id]
    level.campaign.rooms.push({ id, x, z, w: size, d: size, zone, ...(zone === 'feature' && { landmark: theme }) })
    for (const side of [0, size])
      level.walls.push({
        id: id + '/' + side,
        x: side,
        z,
        w: 0.2,
        d: size,
        surface: 'solid',
      })
    if (!id) continue
    level.campaign.portals.push({ a: id - 1, b: id, x, z: z - x, w: 2.4, d: 0.2 })
    for (const s of [-1, 1]) {
      const w = (size - 2.4) / 2
      level.walls.push({ id: 'j' + id + '/' + s, x: x + s * (w / 2 + 1.2), z: z - x, w, d: 0.2, surface: 'solid' })
    }
  }
  for (const z of [0, depth]) level.walls.push({ id: 'wall' + z, x, z, w: size, d: 0.2, surface: 'solid' })
  for (const s of [-1, 1])
    level.walls.push({
      id: 'upright' + s,
      x: x + s * 1.31,
      z: 0.625,
      w: 0.2,
      d: 1.25,
      surface: 'upright',
    })
  furnish(level)
  return level
}

function first(level: CampaignLevel, model: ModelId): Instance {
  const i = level.campaign.instances.find((a) => a.model === model)
  if (!i) throw Error(model + ' missing')
  return i
}

describe('Manifest und Blender-Vorrang', () => {
  it('verifiziert die GLBs samt tatsächlicher Herkunft und Materialslots', () => {
    const { hash, models } = inventory(true)
    expect(hash).toMatch(/^[a-f0-9]{64}$/)
    expect(Object.keys(models).length).toBeGreaterThanOrEqual(41)
    expect(models.desk.materials).toContain('DeskLaminate')
    expect(models.desk.anchors.tabletop).toEqual([0, 0.79, 0])
    expect(() => inspectModel('desk', Buffer.from('glTF'))).toThrow(/desk.glb/)
  })
  it('löst den alten Tisch-Proxy ausschließlich zur Blender-Familie auf', () => {
    expect(resolveAsset('desk')).toEqual({ origin: 'blender', model: 'desk', lods: ['desk'] })
    expect(resolveAsset('plant', 'plant_b').model).toBe('plant_b')
    expect(() => resolveAsset('desk', 'cabinet')).toThrow()
    expect(() => resolveAsset('unbekannt')).toThrow()
    expect(resolveAsset('pipeRun')).toMatchObject({ origin: 'architecture', reason: expect.stringMatching(/Rohr/) })
    const l = wing('office')
    const desk = first(l, 'desk')
    expect(desk.lods).toEqual(['desk'])
    desk.lods.push('proxy' as ModelId)
    expect(() => validateAssets(l)).toThrow(/GLB-Zuordnung/)
  })
  it('verwirft veraltete oder ungültige Verweise ohne Ersatzobjekt', () => {
    const l = wing('office')
    first(l, 'desk').model = 'missing' as ModelId
    expect(() => validateAssets(l)).toThrow(/GLB-Zuordnung/)
    l.campaign.inventory = 'old'
    expect(() => validateAssets(l)).toThrow(/veraltet/)
  })
})

describe('Montage und Freihaltung im fertigen Export', () => {
  for (const theme of ['office', 'airport', 'tunnels'] as const) {
    it('reproduziert und prüft ' + theme + ' nach JSON-Rundung', () => {
      const l = wing(theme)
      const canonical = JSON.stringify(l, (_, v) => (typeof v === 'number' ? +v.toFixed(5) : v))
      validateAssets(JSON.parse(canonical))
      const original = JSON.stringify(l)
      furnish(l)
      expect(JSON.stringify(l)).toEqual(original)
      expect(l.campaign.instances.every((i) => i.origin === 'blender' && i.lods[0] === i.model)).toBe(true)
      expect(l.campaign.lights.length).toBeGreaterThanOrEqual(l.campaign.rooms.length)
    })
  }
  it('nennt Karte, Regel, Instanz und Position des schwebenden Tisches', () => {
    const l = wing('office'),
      d = first(l, 'desk')
    d.y = 0.3
    expect(() => validateAssets(l)).toThrow(
      'office-test / Bodenkontakt / ' + d.id + ' (' + d.x + ', 0.3, ' + d.z + ')'
    )
  })
  it('abgewandte Leuchte und Lampen über einem Durchbruch', () => {
    const l = wing('tunnels'),
      i = first(l, 'cage')
    const yaw = i.yaw
    i.yaw += Math.PI
    expect(() => validateAssets(l)).toThrow(/Wandkontakt|Trägerfläche/)
    i.yaw = yaw
    l.walls.find((w) => w.id === i.mount)!.surface = 'glass'
    expect(() => validateAssets(l)).toThrow(/Wandkontakt/)
  })
  it('Stuhl im Türrahmen', () => {
    const l = wing('office'),
      i = first(l, 'chair')
    const room = l.campaign.rooms[i.room]
    i.x = room.x
    i.z = room.z - room.d / 2 + 1.03
    expect(() => validateAssets(l)).toThrow(/Durchgang/)
  })
  it('falscher Tischbezug und Ventil an einem fremden Anschluss', () => {
    const l = wing('office')
    first(l, 'workstation').mount = 'floor/0'
    expect(() => validateAssets(l)).toThrow(/Tischkontakt/)
    const t = wing('tunnels')
    first(t, 'valve').yaw += Math.PI
    expect(() => validateAssets(t)).toThrow(/Ventilflansch/)
  })
  it('verschobene Traverse, Lichtquelle und fehlender Collider', () => {
    const t = wing('tunnels')
    first(t, 'traverse').z += 0.01
    expect(() => validateAssets(t)).toThrow(/Rohrtraverse/)
    const a = wing('airport')
    a.campaign.lights[0].y -= 0.12
    expect(() => validateAssets(a)).toThrow(/Lichtanker/)
    const o = wing('office')
    o.obstacles.pop()
    expect(() => validateAssets(o)).toThrow(/Kollisionskörper/)
  })
  it('erkennt die verschobene Anbohrschelle einer Schlauchhaspel', () => {
    const l = wing('tunnels')
    const reel = first(l, 'hosereel')
    const pipe = l.campaign.instances.find((i) => i.id === reel.parent)!
    const clips = l.campaign.instances.filter((i) => i.model === 'pipeclamp' && i.parent === pipe.id)
    expect(clips).toHaveLength(2)
    expect(pipe.mount).toBe(reel.mount)
    reel.x += Math.cos(reel.yaw) * 0.012
    reel.z -= Math.sin(reel.yaw) * 0.012
    expect(() => validateAssets(l)).toThrow(/Anschluss der Schlauchhaspel/)
  })
})
