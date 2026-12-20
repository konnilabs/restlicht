import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { validateAssets } from '../tools/levels/assets'
import { models } from '../tools/levels/assetsInventory'

const load = (id: string): CampaignLevel =>
  JSON.parse(readFileSync('public/levels/' + id + '.json', 'utf8'))

describe('Wanddetails im Kampagnenexport', () => {
  for (const id of ['01', '02', '03']) {
    for (const [theme, model] of [['office', 'pinboard'], ['airport', 'kiosk']] as const) {
      it(theme + '-' + id + ' · freie Front gegenüber einem Durchgang', () => {
        const level = load(theme + '-' + id)
        const { rooms, instances, portals } = level.campaign
        const items = instances.filter((i) => i.model === model)
        expect(items.length).toBeGreaterThanOrEqual(2)
        expect(items.length).toBeLessThanOrEqual(model === 'pinboard' ? 4 : 3)
        for (const i of items) {
          const room = rooms[i.room]
          const wall = level.walls.find((w) => w.id === i.mount)!
          expect(wall.surface).toBe('solid')
          expect(portals.some((p) => (p.a === i.room || p.b === i.room) &&
            p.x + wall.x === 2 * room.x && p.z + wall.z === 2 * room.z)).toBe(true)
          expect(i.y).toBe(model === 'pinboard' ? 1.52 : 1.725)
          for (const other of items.filter((o) => o !== i)) {
            const r = rooms[other.room]
            expect(Math.hypot(room.x - r.x, room.z - r.z)).toBeGreaterThanOrEqual(2 * room.w)
          }
          for (const pillar of instances.filter((o) => o.room === i.room && o.model === 'pillar')) {
            const offset = wall.w < wall.d ? pillar.z - i.z : pillar.x - i.x
            expect(Math.abs(offset)).toBeGreaterThan(models.kiosk.dimensions[0] / 2)
          }
        }
        items[0].y += 0.01
        expect(() => validateAssets(level)).toThrow(/Montagehöhe/)
      })
    }
    it('tunnels-' + id + ' · jede Dichtung sitzt auf den vier Leitungsachsen', () => {
      const level = load('tunnels-' + id)
      const { rooms, instances, portals } = level.campaign
      const plates = instances.filter((i) => i.model === 'pipesleeve')
      expect(plates.length).toBeGreaterThanOrEqual(8)
      expect(plates.length).toBeLessThanOrEqual(16)
      for (const room of new Set(plates.map((i) => i.room))) {
        const pair = plates.filter((i) => i.room === room)
        expect(pair).toHaveLength(2)
        const p = portals.find((p) => 'lintel/' + p.a + '/' + p.b === pair[0].mount)!
        expect(p.w).toBeGreaterThan(p.d)
        expect(rooms[p.a].landmark || rooms[p.b].landmark).toBeUndefined()
        const axes = pair.flatMap((i) => {
          expect(i.y).toBeCloseTo(level.ceiling - 0.29, 5)
          expect(i.z).toBeCloseTo(p.z + Math.sign(rooms[room].z - p.z) * p.d / 2, 5)
          return [models.pipesleeve.anchors.left, models.pipesleeve.anchors.right].map(([x]) =>
            i.x + Math.cos(i.yaw) * x - rooms[room].x)
        }).sort((a,b) => a - b)
        for (const [i, dx] of [-0.875, -0.505, 0.505, 0.875].entries()) expect(axes[i]).toBeCloseTo(dx, 5)
      }
      plates[0].x += 0.01
      expect(() => validateAssets(level)).toThrow(/Rohrdurchführung/)
    })
  }
})

describe('Zusätzliche Ausstattung im Kampagnenexport', () => {
  for (const id of ['01', '02', '03']) {
    it('office-' + id + ' · gemeinsames Telefon zwischen den Arbeitsplätzen', () => {
      const level = load('office-' + id)
      const list = level.campaign.instances
      const phones = list.filter((i) => i.model === 'phone')
      expect(phones).toHaveLength(Number(id) + 2)
      for (const i of phones) {
        const desk = list.find((d) => d.id === i.parent)!
        expect(desk.model).toBe('desk')
        expect(i.mount).toBe(desk.id)
        expect(i.y).toBeCloseTo(desk.y + models.desk.anchors.tabletop[1], 5)
        expect(i.yaw).toBe(desk.yaw)
        expect(i.x).toBeCloseTo(desk.x + 0.12 * Math.sin(desk.yaw), 5)
        expect(i.z).toBeCloseTo(desk.z + 0.12 * Math.cos(desk.yaw), 5)
      }
      phones[0].y += 0.01
      expect(() => validateAssets(level)).toThrow(/Tischkontakt/)
    })

    it('airport-' + id + ' · Anhänger folgt der Kupplung des Schleppers', () => {
      const level = load('airport-' + id)
      const list = level.campaign.instances
      const carts = list.filter((i) => i.model === 'trailer')
      expect(carts).toHaveLength(1)
      const [cart] = carts
      const tug = list.find((d) => d.id === cart.parent)!
      expect(tug.model).toBe('tug')
      expect(cart.yaw).toBe(tug.yaw)
      expect(cart.y).toBe(-0.7)
      expect(cart.x).toBe(tug.x)
      expect(cart.z + models.trailer.anchors.hitch[2]).toBeCloseTo(tug.z + models.tug.anchors.hitch[2], 5)
      cart.z -= 0.01
      expect(() => validateAssets(level)).toThrow(/Anhängerkupplung/)
    })

    it('tunnels-' + id + ' · Gitter sitzen flach und vollständig auf Beton', () => {
      const level = load('tunnels-' + id)
      const vents = level.campaign.instances.filter((i) => i.model === 'grille')
      expect(vents).toHaveLength(Number(id) + 2)
      for (const i of vents) {
        const wall = level.walls.find((w) => w.id === i.mount)!
        expect(wall.surface).toBe('solid')
        expect(i.y).toBe(1.95)
        const half = models.grille.dimensions[0] / 2
        if (wall.w < wall.d) {
          expect(i.x).toBeCloseTo(wall.x + Math.sin(i.yaw) * wall.w / 2, 5)
          expect(Math.abs(i.z - wall.z) + half).toBeLessThan(wall.d / 2)
        } else {
          expect(i.z).toBeCloseTo(wall.z + Math.cos(i.yaw) * wall.d / 2, 5)
          expect(Math.abs(i.x - wall.x) + half).toBeLessThan(wall.w / 2)
        }
      }
      const [v] = vents
      v.x += 0.01 * Math.sin(v.yaw)
      v.z += 0.01 * Math.cos(v.yaw)
      expect(() => validateAssets(level)).toThrow(/Wandkontakt/)
    })
  }
})

describe('Ladebänke, Deckenlüftung und Wandkästen', () => {
  for (const id of ['01', '02', '03']) {
    it('airport-' + id + ' · eine Ladebank je ausgewähltem Fenster- oder Gate-Raum', () => {
      const level = load('airport-' + id)
      const { rooms, instances } = level.campaign
      const seats = instances.filter((i) => i.model === 'chargebench')
      expect(seats).toHaveLength(4 + 2 * Number(id))
      expect(new Set(seats.map((s) => s.room)).size).toBe(seats.length)
      expect(models.chargebench.collision).toEqual(models.bench.collision)
      for (const i of seats) {
        const r = rooms[i.room]
        expect(i.role).toBe('bench')
        expect(i.lods).toEqual(['chargebench'])
        expect(r.landmark === 'Gate' || r.x + r.w / 2 === level.width).toBe(true)
        const obstacle = level.obstacles.find((o) => o.kind === 'bench' && o.x === i.x && o.z === i.z)!
        expect(obstacle.yaw).toBe(i.yaw)
        expect([obstacle.w, obstacle.d].sort()).toEqual([0.78, 2.1])
      }
      const wrong = instances.find((i) => i.model === 'bench' && !rooms[i.room].landmark &&
        rooms[i.room].x + rooms[i.room].w / 2 < level.width)!
      wrong.model = 'chargebench'
      wrong.lods = [wrong.model]
      expect(() => validateAssets(level)).toThrow(/Ladebank/)
    })

    it('office-' + id + ' · Lüftung in ganzen Rasterfeldern aller Kopierräume und einzelner Kreuzungen', () => {
      const level = load('office-' + id)
      const { rooms, instances } = level.campaign
      const vents = instances.filter((i) => i.model === 'ceilingvent')
      expect(vents).toHaveLength(2 + 2 * Number(id))
      for (const r of rooms.filter((r) => r.landmark))
        expect(vents.filter((i) => i.room === r.id)).toHaveLength(1)
      for (const i of vents) {
        expect(['junction', 'feature']).toContain(rooms[i.room].zone)
        expect(i.y).toBe(level.ceiling)
        for (const a of [i.x, i.z]) expect(a / 0.625 % 1).toBeCloseTo(0.5, 5)
        for (const lamp of instances.filter((p) => p.room === i.room && p.model === 'panel'))
          expect(Math.hypot(lamp.x - i.x, lamp.z - i.z)).toBeGreaterThan(1.6)
      }
      vents[0].x += 0.01
      expect(() => validateAssets(level)).toThrow(/Lüftungsraster/)
    })

    it('tunnels-' + id + ' · Kasten und beide Durchführungspunkte sind von einer Wand getragen', () => {
      const level = load('tunnels-' + id)
      const { instances } = level.campaign
      const boxes = instances.filter((i) => i.model === 'junctionbox')
      expect(boxes).toHaveLength(Number(id) + 3)
      for (const i of boxes) {
        expect(i.y).toBe(1.55)
        const wall = level.walls.find((w) => w.id === i.mount)!
        expect(wall.surface).toBe('solid')
        expect(instances.some((o) => o.room === i.room && o.model === 'grille')).toBe(false)
        for (const k of ['wall', 'left', 'right'] as const) {
          const [u, , v] = models.junctionbox.anchors[k]
          const x = i.x + u * Math.cos(i.yaw) + v * Math.sin(i.yaw)
          const z = i.z - u * Math.sin(i.yaw) + v * Math.cos(i.yaw)
          if (wall.w < wall.d) {
            expect(x).toBeCloseTo(wall.x + Math.sin(i.yaw) * wall.w / 2, 5)
            expect(Math.abs(z - wall.z) + 0.04).toBeLessThan(wall.d / 2)
          } else {
            expect(z).toBeCloseTo(wall.z + Math.cos(i.yaw) * wall.d / 2, 5)
            expect(Math.abs(x - wall.x) + 0.04).toBeLessThan(wall.w / 2)
          }
        }
      }
      boxes[0].yaw += Math.PI
      expect(() => validateAssets(level)).toThrow(/Trägerfläche|Wandkontakt/)
    })
  }
})
