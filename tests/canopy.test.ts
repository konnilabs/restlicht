import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { canopy } from '../src/canopy'
import { validateAssets } from '../tools/levels/assets'
import { models } from '../tools/levels/assetsInventory'

describe.each(['office-01', 'office-02', 'office-03'])('Technikdach %s', (id) => {
  const load = () => JSON.parse(readFileSync('public/levels/' + id + '.json', 'utf8')) as CampaignLevel
  it('trägt pro Fassadenabschnitt einen Lüfter mit vollständiger Auflage', () => {
    const level = load()
    validateAssets(level)
    const vents = level.campaign.instances.filter((i) => i.model === 'vent')
    const windows = level.walls.filter((w) => w.surface === 'window')
    expect(windows.length).toBeGreaterThan(0)
    expect(vents).toHaveLength(windows.length)
    for (const w of windows) {
      const row = vents.filter((i) => Math.abs(i.z - w.z) + models.vent.dimensions[2] / 2 <= w.d / 2)
      expect(row).toHaveLength(1)
      const [fan] = row
      expect(fan.y + models.vent.min[1]).toBeCloseTo(canopy.y)
      expect(fan.x + models.vent.min[0]).toBeGreaterThan(-canopy.width)
      expect(fan.x + models.vent.max[0]).toBeLessThan(0)
      expect(fan.mount).toBe('canopy/' + fan.room)
    }
  })
  it('weist fehlende, schwebende und überhängende Lüfter ab', () => {
    const level = load()
    const { instances } = level.campaign
    const fan = instances.find((i) => i.model === 'vent')!
    fan.y += 0.1
    expect(() => validateAssets(level)).toThrow(/Vordach/)
    fan.y = canopy.y
    fan.x = -canopy.width
    expect(() => validateAssets(level)).toThrow(/Vordach/)
    instances.splice(instances.indexOf(fan), 1)
    expect(() => validateAssets(level)).toThrow(/Pflichtobjekt vent/)
  })
})
