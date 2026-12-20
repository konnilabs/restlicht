import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { CampaignLevel } from '../src/campaign'
import { clearAt } from '../src/sim'
import { validateAssets } from '../tools/levels/assets'

function load(id: string): CampaignLevel {
  return JSON.parse(readFileSync('public/levels/' + id + '.json', 'utf8'))
}

it.each([1, 2, 3])('Airport 0%i trägt die Markierungen zwischen den Fensterpfosten', (slot) => {
  const level = load('airport-0' + slot)
  const { instances, rooms, lights } = level.campaign
  const markers = instances.filter((i) => i.model === 'beacon')
  expect(markers).toHaveLength(slot + 2)
  expect(new Set(markers.map((m) => m.room)).size).toBe(markers.length)
  for (const m of markers) {
    const room = rooms[m.room]
    expect(room.x + room.w / 2).toBe(level.width)
    expect(m).toMatchObject({ mount: 'apron', x: level.width + 0.49, y: -0.7, yaw: 0 })
    expect(m.z % 2.5).toBe(1.25)
    expect(lights.some((l) => l.mount === m.id)).toBe(false)
    expect(level.obstacles.some((o) => o.x === m.x && o.z === m.z)).toBe(false)
  }
  markers[0].z += 1.25
  expect(() => validateAssets(level)).toThrow(/Markierungsleuchte/)
  instances.splice(instances.indexOf(markers[0]), 1)
  expect(() => validateAssets(level)).toThrow(/Pflichtobjekt beacon/)
})

it.each([1, 2, 3])('Office 0%i lässt die Bedienseite der Aktenvernichter frei', (slot) => {
  const level = load('office-0' + slot)
  const { instances } = level.campaign
  const machines = instances.filter((i) => i.model === 'shredder')
  const solids = [...level.walls, ...level.obstacles]
  expect(machines).toHaveLength(2)
  expect(level.obstacles.filter((o) => o.kind === 'shredder')).toHaveLength(machines.length)
  for (const { parent, room, x, y, z, yaw } of machines) {
    const copier = instances.find((i) => i.id === parent)!
    expect(copier).toMatchObject({ room, model: 'copier', yaw })
    const s = Math.round(Math.sin(yaw)), c = Math.round(Math.cos(yaw))
    expect((x - copier.x) * s + (z - copier.z) * c).toBeCloseTo(0)
    expect(y).toBe(0)
    expect(level.obstacles).toContainEqual({
      kind: 'shredder', x, z, yaw, w: c ? 0.43 : 0.39, d: c ? 0.39 : 0.43,
    })
    expect(clearAt(solids, x, z)).toBe(false)
    expect(clearAt(solids, x + 0.55 * s, z + 0.55 * c)).toBe(true)
  }
  level.obstacles = level.obstacles.filter((o) => o.kind !== 'shredder')
  expect(() => validateAssets(level)).toThrow(/Kollisionskörper/)
})
