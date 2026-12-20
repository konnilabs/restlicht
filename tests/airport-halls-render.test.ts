import { readFileSync } from 'node:fs'
import { Box3, Mesh, Texture, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import type { CampaignLevel, Portal, Wall } from '../src/campaign'
import { Kit } from '../src/kit'
import { Lighting } from '../src/light'
import { renderCampaign } from '../src/renderCampaign'
import { Visibility } from '../src/visibility'

afterEach(() => vi.restoreAllMocks())

// Four bays around the junction (10, 10), with the glass facade at x = 20.
const base: CampaignLevel = JSON.parse(readFileSync('public/levels/airport-01.json', 'utf8'))
const openings: Portal[] = [
  { a: 0, b: 1, x: 10, z: 5, w: 0.2, d: 10, height: base.ceiling },
  { a: 1, b: 3, x: 15, z: 10, w: 10, d: 0.2, height: base.ceiling },
  { a: 2, b: 3, x: 10, z: 15, w: 0.2, d: 10, height: base.ceiling },
  { a: 0, b: 2, x: 5, z: 10, w: 10, d: 0.2, height: base.ceiling },
]
function hall(portals = openings): CampaignLevel {
  const rooms = Array.from({ length: 4 }, (_, id) => ({
    id, x: 5 + (id % 2) * 10, z: 5 + Math.floor(id / 2) * 10, w: 10, d: 10, zone: 'junction',
  }))
  const walls: Wall[] = openings
    .filter((p) => !portals.some((q) => p.a === q.a && p.b === q.b))
    .map((p) => ({ ...p, id: p.a + '/' + p.b, surface: 'solid' }))
  // Only the east-west seam by the glass varies in width in these fixtures.
  const seam = portals.find((p) => p.a === 1 && p.b === 3)
  if (seam && seam.w < 10) {
    const w = (10 - seam.w) / 2
    for (const sign of [-1, 1]) {
      walls.push({ id: 'h15-10/' + sign, x: 15 + sign * (5 - w / 2), z: 10, w, d: 0.2, surface: 'solid' })
    }
  }
  return {
    ...base, width: 20, depth: 20, obstacles: [], walls,
    campaign: { ...base.campaign, rooms, portals, instances: [], lights: [] },
  }
}

function record(level: CampaignLevel) {
  vi.spyOn(Kit.prototype, 'image').mockImplementation(() => new Texture())
  const boxes = vi.spyOn(Kit.prototype, 'box').mockImplementation(() => {})
  const planes = vi.spyOn(Kit.prototype, 'plane').mockImplementation(() => {})
  const labels = vi.spyOn(Kit.prototype, 'label').mockImplementation(() => {})
  renderCampaign(level)
  return { boxes: boxes.mock.calls, planes: planes.mock.calls, labels: labels.mock.calls }
}

it('hält die Halle bis zur Decke frei und führt die Fugen über alle vier Module fort', () => {
  const level = hall()
  const { boxes, planes, labels } = record(level)
  expect(boxes.filter(([x, y, z]) => x < 20 && y > 0.01 && z > 1)).toEqual([])
  expect(planes).toHaveLength(8)
  for (const [, , , w, h, , , , , tile] of planes) {
    expect(Number.isInteger(w / tile) && Number.isInteger(h / tile)).toBe(true)
  }
  expect(labels.map(([name]) => name)).toEqual(['A U S G A N G'])
})

it.each([2, 3])('verschließt das Wandende bei %i offenen Seiten genau einmal', (n) => {
  const level = hall(openings.slice(0, n))
  const { boxes } = record(level)
  expect(boxes.filter(([x, , z, , h]) => x === 10 && z === 10 && h === level.ceiling)).toHaveLength(1)
})

it('erhält bei einem breiten Durchgang den Sturz und hält die Pfosten außerhalb der lichten Weite', () => {
  const level = hall([{ ...openings[1], w: 8.6, height: 6.55 }])
  const { boxes, planes } = record(level)
  const posts = boxes.filter(([, , z, , h]) => z === 10 && h === 6.55)
  expect(posts).toHaveLength(2)
  for (const [x, , , w] of posts) expect(Math.abs(x - 15) - w / 2).toBeCloseTo(4.3)
  const faces = planes.filter(([, , , w]) => w === 8.6)
  expect(faces).toHaveLength(2)
  for (const [, y, , , h] of faces) {
    expect(y + h / 2).toBeCloseTo(level.ceiling)
    expect(y - h / 2).toBeCloseTo(6.55)
  }
})

it('lässt die diagonale Sicht durch den Mittelpunkt offen, auch beim Überqueren der Modulgrenze', () => {
  const level = hall()
  const visibility = new Visibility(level)
  const meshes = level.campaign.rooms.map(({ x, z }) => {
    const mesh = new Mesh()
    mesh.visible = false
    visibility.batch(mesh, new Box3().setFromCenterAndSize(new Vector3(x, 2, z), new Vector3(1, 1, 1)))
    return mesh
  })
  for (const x of [5, 9.9, 10, 10.1, 15]) {
    visibility.update(x, x)
    expect(meshes.every((mesh) => mesh.visible)).toBe(true)
  }
})

it('lässt schräges Sonnenlicht durch geöffnete Module, aber nicht durch Wand oder Sturz', () => {
  const sample = (portals: Portal[], y: number) => new Lighting(hall(portals), []).sample(15, y, 12, 1).r
  const raised = [{ ...openings[1], w: 8.6, height: 6.55 }]
  const low = [{ ...openings[1], w: 8.6, height: 5.3 }]
  // The ray to the facade crosses z = 10 at x = 18.08 and 1.06 m above the sample.
  expect(sample([], 1)).toBeLessThan(sample(openings, 1))
  expect(sample([{ ...openings[1], w: 6, height: 5.3 }], 1)).toBeCloseTo(sample([], 1))
  expect(sample(low, 1)).toBeCloseTo(sample(openings, 1))
  expect(sample(low, 5)).toBeLessThan(sample(raised, 5))
  expect(sample(raised, 5)).toBeCloseTo(sample(openings, 5))
  // On the threshold, the right jamb blocks the nearest pane but not the sun.
  const field = new Lighting(hall(raised), [])
  expect(field.sample(14, 1, 10, 1).r).toBeGreaterThan(field.sample(14, 1, 10, -1).r)
})
