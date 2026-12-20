import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, it } from 'vitest'
import type { CampaignLevel, Catalog } from '../src/campaign'
import { campaignLamps, Lighting } from '../src/light'
import { models } from '../public/assets/models/manifest.json'

it('zeigt von unten die emittierende Opalwanne über die gesamte Schiene', async () => {
  const data = readFileSync('public/' + models.lightstrip.file)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  scene.updateMatrixWorld()
  for (const x of [-1.35, 0, 1.35]) {
    const ray = new Raycaster(new Vector3(x, -1, 0), new Vector3(0, 1, 0))
    const [hit] = ray.intersectObject(scene, true)
    expect(hit.distance).toBeCloseTo(1)
    expect(hit.object).toMatchObject({ material: { name: 'StripDiffuser' } })
    expect(hit.face?.normal.y).toBeCloseTo(-1)
  }
})

const catalog: Catalog = JSON.parse(readFileSync('public/levels/index.json', 'utf8'))
it.each(catalog.levels.filter((entry) => entry.theme === 'airport'))(
  '$id montiert jede Lichtquelle an einer Leuchte und verhindert Überstrahlung der Decke',
  ({ file }) => {
    const level: CampaignLevel = JSON.parse(readFileSync('public' + file, 'utf8'))
    const { campaign: c, ceiling } = level
    const strips = c.instances.filter((i) => i.model === 'lightstrip')
    const lamps = campaignLamps(c)
    const field = new Lighting(level, lamps)
    expect(lamps.filter((l) => l.stripHalf)).toHaveLength(strips.length)
    expect(strips).toHaveLength(c.rooms.length * 4)
    for (const strip of strips) {
      const l = lamps[c.lights.findIndex((a) => a.mount === strip.id)]
      expect(l).toMatchObject({ x: strip.x, y: strip.y, z: strip.z, stripHalf: models.lightstrip.anchors.right[0] })
      expect(l.y + models.lightstrip.anchors.mountL[1]).toBeCloseTo(ceiling, 5)
      const bounce = field.sample(l.x, ceiling, l.z, 0, -1, 0).b
      const down = field.sample(l.x, l.y - 1, l.z, 0, 1, 0).b
      expect(bounce).toBeLessThan(1)
      expect(down).toBeGreaterThan(5 * bounce)
    }
  }
)
