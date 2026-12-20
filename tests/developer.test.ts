import { afterEach, describe, expect, it, vi } from 'vitest'
import { Gait } from '../src/gait'
import { pose } from '../src/levels'
import { FrameMeter } from '../src/monitor'
import { preferences } from '../src/options'

describe('Schrittkontakt', () => {
  it.each([0, 0.5, 1])('folgt der Strecke unabhängig vom Bobbing (%s)', (bob) => {
    const gait = new Gait()
    const steps: number[] = []
    for (let i = 0; i <= 100; i++) {
      if (gait.advance(pose(0.06 * i, 0.08 * i), 1 / 30, bob, 'play')) steps.push(i)
    }
    expect(steps).toEqual([19, 37, 56, 74, 92])
    expect(gait.amount).toBeCloseTo(bob, 4)
    for (let i = 0; i < 120; i++) {
      const stopped = { ...pose(6, 8, i / 30), crouch: i / 120 }
      expect(gait.advance(stopped, 1 / 60, bob, 'play')).toBe(false)
    }
    expect(gait.amount).toBeCloseTo(0)
  })
  it('halbiert die bisherige Frequenz beim Gehen, Ducken und in der Vorschau', () => {
    for (const speed of [3.1, 1.55]) {
      const gait = new Gait()
      const preview = new Gait()
      gait.advance(pose(0, 0), 0, 1, 'play')
      let contacts = 0
      for (let frame = 1; frame <= 600; frame++) {
        const distance = (speed * frame) / 60
        if (gait.advance(pose(distance, 0), 1 / 60, 1, 'play')) contacts++
        preview.advance(pose(0, 0), 1 / 60, 1, 'preview')
      }
      expect(gait.phase).toBeCloseTo((3.42 * speed * 10) / 2)
      expect(contacts).toBe(speed === 3.1 ? 16 : 8)
      expect(preview.phase).toBeCloseTo((3.42 * 2.7 * 10) / 2)
      expect(gait.amount).toBeCloseTo(Math.min(1, speed / 2.5))
    }
  })
  it('bleibt bei Kamerafahrt, Rücksprung und Vorschau stumm', () => {
    const gait = new Gait()
    for (const mode of ['tour', 'preview'] as const) {
      for (let i = 0; i < 60; i++) expect(gait.advance(pose(i / 10, 2), 1 / 30, 1, mode)).toBe(false)
      if (mode === 'tour') expect(gait.amount).toBe(0)
      else expect(gait.amount).toBeGreaterThan(0.9)
      gait.reset()
      expect(gait.advance(pose(0, 0), 1 / 60, 1, 'play')).toBe(false)
      expect(gait.advance(pose(7, 0), 1 / 60, 1, 'play')).toBe(false)
      expect(gait.phase).toBe(0)
    }
  })
})

describe('Statistik und Einstellungen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mittelt Bildabstände und schließt Pausenzeiten aus', () => {
    const meter = new FrameMeter()
    for (let i = 0; i < 15; i++) expect(meter.sample((i * 1000) / 60)).toBeUndefined()
    const high = meter.sample(250)!
    expect(high.fps).toBeCloseTo(60)
    expect(high.ms).toBeCloseTo(16.667)
    meter.reset()
    for (let i = 0; i < 10; i++) expect(meter.sample(5000 + i * 25)).toBeUndefined()
    expect(meter.sample(5250)).toEqual({ fps: 40, ms: 25 })
  })

  it('übernimmt alte Einstellungen und akzeptiert nur explizite Schalterwerte', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.stubGlobal('innerWidth', 1000)
    vi.stubGlobal('innerHeight', 700)
    const getItem = vi.fn().mockReturnValue('{"sound":false,"fov":79}')
    vi.stubGlobal('localStorage', { getItem })
    expect(preferences()).toMatchObject({ developer: false, footsteps: true, sound: false, fov: 79 })
    getItem.mockReturnValue('{"footsteps":false,"developer":true}')
    expect(preferences()).toMatchObject({ developer: true, footsteps: false })
    getItem.mockReturnValue('{"footsteps":0,"developer":"true"}')
    expect(preferences()).toMatchObject({ developer: false, footsteps: true })
  })
})
