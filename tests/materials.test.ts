import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { defineMaterials, surfaceQuery } from '@engine/materials'
import { levels } from '../src/levels'
import { drains, finishProfile, floorFinish, floorSounds, materialSlots, modelProfile, surfaceAt, waterFilm } from '../src/materials'
import { inWaterFilm } from '../src/standingWater'
import data from '../src/materials.json'
import type { CampaignLevel } from '../src/campaign'

describe('Materialkatalog der Engine', () => {
  it('trennt Spiel-IDs von ihren schreibgeschützten Laufzeitprofilen', () => {
    const source = structuredClone(data)
    const result = defineMaterials(source)
    const metal = result.drain
    expect(metal.id).toBe('drain')
    source.profiles.drain.light.roughness = 0.02
    expect(metal.light.roughness).toBe(data.profiles.drain.light.roughness)
    for (const value of [result, metal, metal.light, metal.step, metal.physics]) expect(Object.isFrozen(value)).toBe(true)
  })

  it('weist unbekannte Felder, Einheitenfehler und defekte Referenzdaten vor Verwendung zurück', () => {
    expect(() => defineMaterials({ ...data, version: 2 })).toThrow(/version/)
    expect(() => defineMaterials({ version: 1, profiles: {} })).toThrow(/Empty/)
    expect(() => defineMaterials({ version: 1, profiles: { '': data.profiles.fabric } })).toThrow(/ID/)
    const source = structuredClone(data)
    const floor = source.profiles.wet
    floor.light.roughness = 1.01
    expect(() => defineMaterials(source)).toThrow('wet.light.roughness')
    floor.light.roughness = 1
    floor.step.attackMs = 0
    expect(() => defineMaterials(source)).toThrow('wet.step.attackMs')
    floor.step.attackMs = 8
    floor.step.ringHz = NaN
    expect(() => defineMaterials(source)).toThrow('wet.step.ringHz')
    floor.step.ringHz = 0
    floor.physics.friction = -1
    expect(() => defineMaterials(source)).toThrow('wet.physics.friction')
    floor.physics.friction = 0.6
    Object.assign(floor.light, { reflection: 0.5 })
    expect(() => defineMaterials(source)).toThrow('wet.light.reflection')
  })

  it('wertet Schichten von oben nach unten in Weltkoordinaten aus', () => {
    const library = defineMaterials(data)
    const at = surfaceQuery(library.wet, [
      { surface: library.waterFilm, contains: (x) => x < 5 },
      { surface: library.drain, contains: (_, z) => z < 5 },
    ])
    expect(at(7, 7)).toBe(library.wet)
    expect(at(4, 7)).toBe(library.waterFilm)
    expect(at(4, 4)).toBe(library.drain)
    expect(at(7, 4)).toBe(library.drain)
  })
})

describe('RESTLICHT-Oberflächen', () => {
  it('verwendet auf allen zwölf Karten dieselben Profile für Darstellung und Auftritt', () => {
    for (const classic of levels) {
      const expected = finishProfile(floorFinish(classic.id))
      expect(surfaceAt(classic, classic.start.x, classic.start.z)).toBe(expected)
      expect(floorSounds(classic)[0]).toBe(expected.step)
      for (let slot = 1; slot <= 3; slot++) {
        const path = 'public/levels/' + classic.id + '-0' + slot + '.json'
        const level: CampaignLevel = JSON.parse(readFileSync(path, 'utf8'))
        expect(surfaceAt(level, level.start.x, level.start.z)).toBe(expected)
        expect(surfaceAt(level, 20.3, 24.93)).toBe(expected)
        expect(surfaceAt(level, 20.7, 26.9)).toBe(expected)
        expect(floorSounds(level)).toEqual([expected.step])
      }
    }
  })

  it('bindet die vorhandenen GLB-Slots an stabile IDs und lässt Sonderoberflächen unangetastet', () => {
    const manifest = JSON.parse(readFileSync('public/assets/models/manifest.json', 'utf8'))
    const slots = new Set(Object.values<{ materials: string[] }>(manifest.models).flatMap(m => m.materials))
    for (const [slot, id] of Object.entries(materialSlots)) {
      expect(slots.has(slot), slot).toBe(true)
      expect(modelProfile(slot)?.id, slot).toBe(id)
    }
    expect(modelProfile('MugGlaze')!.light.roughness).toBeLessThan(modelProfile('DeskLaminate')!.light.roughness)
    expect(modelProfile('StationLED')).toBeUndefined()
    expect(modelProfile('constructor')).toBeUndefined()
  })

  it('unterscheidet Beton, Wasser und Metall auch auf dem Rost am Rand des Wasserfilms', () => {
    const level = levels.find(l => l.id === 'tunnels')!
    expect(surfaceAt(level, 19.95, 30.28)).toBe(finishProfile('wet'))
    expect(surfaceAt(level, 20.3, 24.93)).toBe(waterFilm)
    expect(surfaceAt(level, 20.3, 24.93).step?.splash).toBeGreaterThan(0)
    expect(waterFilm.light.roughness).toBeLessThan(finishProfile('wet').light.roughness)
    for (const drain of drains) {
      expect(surfaceAt(level, drain.x, drain.z)).toBe(modelProfile('DrainIron'))
      expect(surfaceAt(level, drain.x, drain.z).step?.ringHz).toBeGreaterThan(0)
    }
    const { x, z, w, d } = drains[0]
    let wetPoints = 0
    for (let a = x - w / 2 + 0.01; a < x + w / 2; a += 0.02) {
      for (let b = z - d / 2 + 0.01; b < z + d / 2; b += 0.02) {
        if (inWaterFilm(a, b)) wetPoints++
        expect(surfaceAt(level, a, b).id).toBe('drain')
      }
    }
    expect(wetPoints).toBeGreaterThan(0)
  })
})
