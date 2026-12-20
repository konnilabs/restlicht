import { Box3, Matrix4, Texture, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'
import { buildTunnels } from '../src/tunnels'

vi.mock('../src/textures', () => ({ paint: () => new Texture() }))
afterEach(() => vi.restoreAllMocks())

it('ersetzt zwei Ringe nur an einem gemeinsamen geraden Abschnitt im Licht einer Wandleuchte', () => {
  const level = levels[2]
  const model = vi.spyOn(Kit.prototype, 'model').mockImplementation(() => {})
  const tubes = vi.spyOn(Kit.prototype, 'tube').mockImplementation(() => {})
  const rings = vi.spyOn(Kit.prototype, 'pipe').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'image').mockImplementation(() => new Texture())
  vi.spyOn(Kit.prototype, 'box').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'plane').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'label').mockImplementation(() => {})
  const { lights } = buildTunnels(level)
  const { anchors, min, max } = models.upperclamp
  const fixtures = model.mock.calls.filter(([id]) => id === 'upperclamp')
  expect(fixtures).toHaveLength(10)
  const runs = tubes.mock.calls.flatMap(([geo]) => {
    if (geo.type !== 'CylinderGeometry') return []
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    return [{ box, center: box.getCenter(new Vector3()) }]
  })

  for (const [, x, y, z, yaw = 0] of fixtures) {
    const matrix = new Matrix4().makeRotationY(yaw).setPosition(x, y, z)
    const extent = new Box3(new Vector3(...min), new Vector3(...max)).applyMatrix4(matrix)
    const mount = new Vector3(...anchors.wall).applyMatrix4(matrix)
    const alongX = Math.abs(Math.cos(yaw)) > 0.5
    const along = alongX ? 'x' : 'z', across = alongX ? 'z' : 'x'
    const side = Math.sign(alongX ? Math.cos(yaw) : Math.sin(yaw))
    expect(level.walls.some((w) =>
      Math.abs(w[across] + side * (alongX ? w.d : w.w) / 2 - mount[across]) < 1e-5 &&
      Math.abs(w[along] - mount[along]) + max[0] <= (alongX ? w.w : w.d) / 2
    )).toBe(true)
    expect(lights.lamps.some((l) =>
      (l[across] - mount[across]) * side > 0 && Math.hypot(l.x - x, l.z - z) < 0.67
    )).toBe(true)
    expect(extent.max.y).toBeLessThan(2.81 - 0.065 / 2)
    expect(extent.min.y).toBeGreaterThan(2.11 + models.cage.max[1])
    expect(rings.mock.calls.some(([cx, cy, cz]) => extent.containsPoint(new Vector3(cx, cy, cz)))).toBe(false)

    for (const [anchor, radius] of [[anchors.large, 0.087], [anchors.small, 0.052]] as const) {
      const axis = new Vector3(...anchor).applyMatrix4(matrix)
      expect(runs.filter(({ box, center }) =>
        Math.abs(center[across] - axis[across]) < 1e-5 &&
        Math.abs(center.y - axis.y) < 1e-5 &&
        Math.abs(box.max.y - axis.y - radius) < 1e-5 &&
        box.min[along] < extent.min[along] && box.max[along] > extent.max[along]
      )).toHaveLength(1)
    }
  }
})
