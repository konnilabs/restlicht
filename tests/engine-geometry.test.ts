import { expect, it } from 'vitest'
import { diskClear, entry, sweepClear } from '@engine/geometry'

const box = { x: 1, z: -1, w: 4, d: 2 }

it('distinguishes penetration from tangency at edges and corners', () => {
  expect(diskClear([box], 1, -1, 0.5)).toBe(false)
  expect(diskClear([box], -1.5, -1, 0.5)).toBe(true)
  expect(diskClear([box], -1.49, -1, 0.5)).toBe(false)
  expect(diskClear([box], 3.3, 0.4, 0.5)).toBe(true)
  expect(diskClear([box], 3.3, 0.39, 0.5)).toBe(false)
})

it('returns the first segment contact including expansion, inside starts and parallel misses', () => {
  const left = { x: -3, z: -1 }, right = { x: 5, z: -1 }
  expect(entry(left, right, box)).toBe(0.25)
  expect(entry(right, left, box, 1)).toBe(0.125)
  expect(entry(box, right, box)).toBe(0)
  expect(entry({ x: 1, z: 2 }, { x: 1, z: 1 }, box)).toBe(Infinity)
  expect(entry({ x: 1, z: 2 }, { x: 1, z: 1 }, box, 0, 1)).toBe(1)
  expect(entry({ x: -3, z: 1 }, { x: 5, z: 1 }, box)).toBe(Infinity)
})

it('blocks high-speed crossings and allows sliding along a tangent', () => {
  const clear = (z: number) => sweepClear({ x: -100, z }, { x: 100, z }, [box], 0.5)
  expect(clear(-1)).toBe(false)
  expect(clear(0.49)).toBe(false)
  expect(clear(0.5)).toBe(true)
})

it('checks the closest point on a diagonal against the rounded corner', () => {
  const clear = (offset: number) => sweepClear({ x: 3, z: offset }, { x: 3 + offset, z: 0 }, [box], 0.5)
  expect(clear(0.8)).toBe(true)
  expect(clear(0.7)).toBe(false)
})
