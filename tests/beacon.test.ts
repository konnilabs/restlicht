import { Box3, Texture, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { base } from '../src/architecture'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'

afterEach(() => vi.restoreAllMocks())

it('stellt im klassischen Airport sechs Markierungsleuchten mittig vor freie Fensterfelder', () => {
  const level = levels[1]
  vi.spyOn(Kit.prototype, 'image').mockImplementation(() => new Texture())
  vi.spyOn(Kit.prototype, 'label').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'plane').mockImplementation(() => {})
  const pipes = vi.spyOn(Kit.prototype, 'pipe').mockImplementation(() => {})
  const boxes = vi.spyOn(Kit.prototype, 'box').mockImplementation(() => {})
  const modelsPlaced = vi.spyOn(Kit.prototype, 'model').mockImplementation(() => {})
  const { scene } = base(level, [])
  const apron = new Box3().setFromObject(scene.getObjectByName('apron')!).expandByScalar(1e-5)
  const frames = boxes.mock.calls.filter(([x]) => x === level.width)
  const facadeEdge = Math.max(...frames.map(([x, , , w]) => x + w / 2))
  const posts = frames.filter(([, , , , h]) => h === level.ceiling).map(([, , z]) => z).sort((a, b) => a - b)
  const markers = modelsPlaced.mock.calls.filter(([name]) => name === 'beacon')
  expect(markers).toHaveLength(6)
  const bays = new Set<number>()
  for (const [, x, y, z] of markers) {
    const { min, max, anchors } = models.beacon
    const bounds = new Box3(new Vector3(...min), new Vector3(...max)).translate(new Vector3(x, y, z))
    expect(bounds.min.x).toBeGreaterThan(facadeEdge)
    expect(apron.containsPoint(bounds.min)).toBe(true)
    expect(apron.containsPoint(new Vector3(bounds.max.x, bounds.min.y, bounds.max.z))).toBe(true)
    const next = posts.findIndex((post) => post > z)
    expect(next).toBeGreaterThan(0)
    expect(z).toBeCloseTo((posts[next - 1] + posts[next]) / 2)
    bays.add(next)
    const lensY = y + anchors.lens[1]
    expect(frames.some(([, cy, cz, , h, d]) => Math.abs(cz - z) < d / 2 && Math.abs(cy - lensY) < h / 2)).toBe(false)
  }
  expect(bays.size).toBe(markers.length)
  // The recessed blue runway lights remain, the old cylinders beside the glass must be gone.
  expect(pipes.mock.calls.some(([x]) => x > level.width && x < level.width + 1)).toBe(false)
})
