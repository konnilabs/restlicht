import { readFileSync } from 'node:fs'
import { Matrix4, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { mugShadows } from '../src/mug'
import { models } from '../public/assets/models/manifest.json'

it('trägt alle fünf Logobalken auf der äußeren Glasur zur Sitzseite', async () => {
  const data = readFileSync('public/' + models.mug.file)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  scene.updateMatrixWorld()
  // Sample the four tips of each printed bar, including the two longest
  // strokes nearest the taper. None may fall inside the cavity mask.
  for (let bar = -2; bar <= 2; bar++) {
    for (const dx of [-0.00168, 0.00168]) for (const side of [-1, 1]) {
      const x = bar * 0.005 + dx, y = 0.055 + side * (0.009 - bar * 0.0016)
      const [hit] = new Raycaster(new Vector3(x, y, 0.1), new Vector3(0, 0, -1)).intersectObject(scene)
      expect(hit.object).toMatchObject({ material: { name: 'MugGlaze' } })
      expect(hit.point.z).toBeGreaterThan(0.03)
      expect(Math.hypot(x, hit.point.z)).toBeGreaterThan(0.04)
    }
  }
})

it.each([1, 2, 3])('Office 0%i richtet Kontaktschatten nach Tisch und Henkel aus', (slot) => {
  const level: CampaignLevel = JSON.parse(readFileSync('public/levels/office-0' + slot + '.json', 'utf8'))
  const cups = level.campaign.instances.filter((i) => i.model === 'mug')
  const shadows = mugShadows(cups.map(({ x, y, z, yaw }) => ({
    matrix: new Matrix4().makeRotationY(yaw).setPosition(x, y, z),
  })))
  expect(shadows.count).toBe(cups.length)
  expect(shadows.material.depthWrite).toBe(false)
  const ring = shadows.geometry.getAttribute('position')
  const local = new Vector3().fromBufferAttribute(ring, ring.count - 1)
  expect(local.x).toBeGreaterThan(models.mug.anchors.handle[0])
  for (const [i, cup] of cups.entries()) {
    const desk = level.campaign.instances.find((d) => d.id === cup.parent)!
    const matrix = new Matrix4()
    shadows.getMatrixAt(i, matrix)
    const edge = local.clone().applyMatrix4(matrix)
    expect(edge.x).toBeCloseTo(cup.x + local.x * Math.cos(cup.yaw), 5)
    expect(edge.z).toBeCloseTo(cup.z - local.x * Math.sin(cup.yaw), 5)
    const height = edge.y - (desk.y + models.desk.anchors.tabletop[1])
    expect(height).toBeGreaterThan(0)
    expect(height).toBeLessThan(0.001)
  }
  shadows.geometry.dispose()
  shadows.material.dispose()
  shadows.dispose()
})
