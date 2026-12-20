import { Box3, Matrix4, Texture, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { buildAirport } from '../src/airport'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'

vi.mock('../src/textures', () => ({ paint: () => new Texture() }))
afterEach(() => vi.restoreAllMocks())

it('trägt die Lautsprecher über den Gates an der Blende und im Transferflügel an der Wand', () => {
  vi.spyOn(Kit.prototype, 'image').mockImplementation(() => new Texture())
  vi.spyOn(Kit.prototype, 'label').mockImplementation(() => {})
  vi.spyOn(Kit.prototype, 'picture').mockImplementation(() => {})
  const planes = vi.spyOn(Kit.prototype, 'plane').mockImplementation(() => {})
  const boxes = vi.spyOn(Kit.prototype, 'box').mockImplementation(() => {})
  const placed = vi.spyOn(Kit.prototype, 'model').mockImplementation(() => {})
  buildAirport(levels[1])

  const parts = placed.mock.calls.map(([id, x, y, z, yaw = 0, , scale = 1, pitch = 0]) => {
    const { min, max } = models[id]
    const size = typeof scale === 'number' ? new Vector3().setScalar(scale) : new Vector3(...scale)
    const matrix = new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(pitch)).scale(size)
    matrix.setPosition(x, y, z)
    return { id, x, y, z, yaw, bounds: new Box3(new Vector3(...min), new Vector3(...max)).applyMatrix4(matrix) }
  })
  const speakers = parts.filter((p) => p.id === 'speaker')
  const hall = speakers.filter((p) => p.x > 15)
  const gates = parts.filter((p) => p.id === 'gateplate')
  expect(speakers).toHaveLength(4)
  expect(hall.map((p) => p.z).sort()).toEqual(gates.map((p) => p.z).sort())
  expect(hall).toHaveLength(3)
  for (const p of speakers) {
    const { min, max } = p.bounds
    expect(p.yaw).toBe(Math.PI / 2)
    expect(parts.some((q) => p !== q && p.bounds.intersectsBox(q.bounds))).toBe(false)
    if (p.x > 15) {
      // The continuous fascia projects 20 mm beyond the plaster at the gates.
      expect(min.y).toBeGreaterThanOrEqual(4.8)
      expect(boxes.mock.calls.some(([x, y, z, w, h, d]) =>
        Math.abs(x + w / 2 - min.x) < 1e-5 && y - h / 2 <= min.y && y + h / 2 >= max.y &&
        z - d / 2 <= min.z && z + d / 2 >= max.z
      )).toBe(true)
    } else {
      expect(min.y).toBeGreaterThan(3)
      expect(planes.mock.calls.some(([x, y, z, w, h, yaw, , , finish]) =>
        finish === 'plaster' && yaw === p.yaw && Math.abs(x - min.x) < 1e-5 &&
        z - w / 2 <= min.z && z + w / 2 >= max.z && y + h / 2 >= max.y
      )).toBe(true)
      const ceiling = planes.mock.calls.find(([, , , , , , , , finish]) => finish === 'ceiling')!
      expect(max.y + 0.4).toBeLessThan(ceiling[1])
    }
  }
})
