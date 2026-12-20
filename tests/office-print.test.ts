import { readFileSync } from 'node:fs'
import { InstancedMesh, Matrix4, Texture, Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import type { CampaignLevel } from '../src/campaign'
import { Kit } from '../src/kit'

vi.mock('../src/textures', () => ({ paint: () => new Texture() }))
afterEach(() => vi.unstubAllGlobals())

it.each([1, 2, 3])('Office 0%i trägt die gedrehten Einleger vor dem Papier und unter der Metallkante', async (slot) => {
  const level: CampaignLevel = JSON.parse(readFileSync('public/levels/office-0' + slot + '.json', 'utf8'))
  const { instances, rooms } = level.campaign
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync('public' + url))))
  const k = new Kit(level, [])
  const parents = instances.filter((p) => p.model === 'cabinet' || p.model === 'tray')
  for (const p of parents) k.model(p.model, p.x, p.y, p.z, p.yaw, p.variant, p.scale)
  await k.finish()
  const labels = k.scene.children.filter((m): m is InstancedMesh =>
    m instanceof InstancedMesh && m.name.startsWith('office/inserts/'))
  expect(labels).toHaveLength(3)
  expect(new Set(labels.map((mesh) => mesh.material)).size).toBe(1)
  const matrix = new Matrix4()
  for (const mesh of labels) {
    const kind = mesh.name.split('/')[2]
    const tray = kind === 'tray'
    const cards = tray ? [models.tray.anchors.left, models.tray.anchors.right] : [
      models.cabinet.anchors.card1, models.cabinet.anchors.card2, models.cabinet.anchors.card3,
    ]
    const items = parents.filter((p) => p.model === 'tray'
      ? tray : !tray && (rooms[p.room].zone === 'feature') === (kind === 'supplies'))
    expect(mesh.count).toBe(items.length)
    const { position, uv } = mesh.geometry.attributes
    expect(position.count).toBe(cards.length * 4)
    for (const [j, [x, y, z]] of cards.entries()) {
      const centre = new Vector3()
      for (let i = 4 * j; i < 4 * j + 4; i++) {
        centre.add(new Vector3().fromBufferAttribute(position, i))
        expect(Math.floor(uv.getX(i) * 2)).toBe(tray ? j : kind === 'archive' ? 0 : 1)
        expect(Math.floor(4 * (1 - uv.getY(i)))).toBe(tray ? 3 : j)
      }
      centre.multiplyScalar(0.25)
      expect(centre.x).toBeCloseTo(x, 6)
      expect(centre.y).toBeCloseTo(y, 6)
      expect(centre.z - z).toBeCloseTo(tray ? 0.001 : 0.002, 6)
      expect(centre.z).toBeLessThan(tray ? 0.17 : 0.397)
    }
    for (const [i, p] of items.entries()) {
      mesh.getMatrixAt(i, matrix)
      const parent = new Matrix4().makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)
      expect(matrix.elements).toEqual(Array.from(new Float32Array(parent.elements)))
    }
  }

  // Moving across portals compacts the parent batches. Every visible holder
  // must still have exactly one insert set at the same transform.
  const transforms = (mesh: InstancedMesh) =>
    Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, matrix)
      return matrix.elements.join(',')
    })
  for (const { x, z } of rooms) {
    for (const run of k.motion) run(x, z, 0)
    const cabinets = k.scene.getObjectByName('blender/cabinet:') as InstancedMesh
    const trays = k.scene.getObjectByName('blender/tray:') as InstancedMesh
    expect(labels.flatMap(transforms).sort()).toEqual([...transforms(cabinets), ...transforms(trays)].sort())
  }
  k.dispose()
})
