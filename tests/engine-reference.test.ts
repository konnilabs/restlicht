import { expect, it } from 'vitest'
import { Game, IDLE, type Command } from '../src/sim'
import { levels, pose } from '../src/levels'

// Flat stretch, same movement parameters and score identity as the office.
export const course = { ...levels[0], walls: [], obstacles: [], start: pose(0, 40), exit: pose(0, 0) }
const walk = { ...IDLE, forward: 1 }

it('4 s Karte, 3 s gehen, 10 s pausieren, 2 s gehen', () => {
  let ms = 0
  const g = new Game(course, null, () => ms)
  g.toggleMap()
  ms = 4000
  g.step(walk)
  expect(g.pose).toEqual(course.start)
  g.toggleMap()
  for (let n = 1; n <= 180; n++) g.step(walk, (ms = 4000 + (n * 1000) / 60))
  g.pause()
  const before = { ...g.pose }
  ms += 10000
  g.step(walk)
  expect(g.pose).toEqual(before)
  g.resume()
  for (let n = 1; n <= 120; n++) g.step(walk, (ms = 17000 + (n * 1000) / 60))
  expect([g.maps, g.elapsed]).toEqual([1, 9000])
  expect(g.pose.z).toBeCloseTo(24.92, 1)
})

it('bewertet Gleichstand und langsameren Lauf ohne weiteren Schreibzugriff', () => {
  let ms = 0
  const writes: [string, string][] = []
  const g = new Game(
    { ...course, start: pose(0, 1) },
    {
      getItem: () => writes.at(-1)?.[1] ?? null,
      setItem: (key, value) => writes.push([key, value]),
    },
    () => ms
  )
  for (const delay of [0, 0, 1000]) {
    g.restart()
    g.toggleMap()
    ms += delay
    g.toggleMap()
    for (let i = 0; i < 80; i++) g.step(walk, (ms += 20))
    expect(g.mode).toBe('result')
    expect(g.elapsed).toBe(g.best! + delay)
    expect(g.record).toBe(ms === 1600)
    expect(writes).toEqual([['restlicht:best:office:' + course.seed + ':' + course.version, String(g.best)]])
  }
})

export function trace(i: number): Command {
  return {
    forward: +(i < 90),
    right: +(i >= 70 && i < 115),
    turn: +(i >= 25 && i < 40),
    lookX: i === 3 ? 0.12 : 0,
    lookY: i === 3 ? -0.07 : 0,
    crouch: i >= 45 && i < 75,
  }
}
it('schützt Beschleunigung, Drehung, Blickdelta, Ducken und Dämpfung gegen doppelte Eingabe', () => {
  function run(duplicate: boolean) {
    let ms = 0
    const g = new Game(course, null, () => ms)
    for (let i = 0; i <= 150; i++) g.step(trace(duplicate && i === 4 ? 3 : i), (ms = (i * 1000) / 60))
    return g.pose
  }
  expect(run(false)).toMatchObject({ yaw: expect.closeTo(-0.6825, 6), pitch: 0.07, crouch: 0 })
  expect(run(true)).not.toEqual(run(false))
})

import { Runtime } from '@engine/core'
import { sample, type GameRuntime } from '../src/input'

it('replays RESTLICHT actions, physics and system order at 30, 60 and 120 fps', () => {
  function replay(fps: number) {
    let ms = 0
    const game = new Game(course, null, () => ms)
    const rt: GameRuntime = new Runtime()
    const states: unknown[] = []
    rt.add({
      id: 'input',
      beforeTick(i) {
        sample(rt, trace(i))
        if (i === 5 || i === 109) rt.action('crouch')
      },
    })
    rt.add({
      id: 'game',
      dependsOn: ['input'],
      tick({ tick, dt, held, deltas, actions }) {
        ms = (tick * 1000) / 60
        game.fixed(
          {
            forward: held.forward!,
            right: held.right!,
            turn: held.turn!,
            lookX: deltas.lookX!,
            lookY: deltas.lookY!,
            crouch: !!held.crouch,
          },
          dt
        )
        states.push([tick, actions, game.mode, game.started, { ...game.pose }, game.elapsed])
      },
    })
    rt.add({
      id: 'after',
      tick({ tick }) {
        states.push('after ' + tick)
      },
    })
    rt.start()
    for (let i = 0; i <= fps * 3; i++) rt.frame((i * 1000) / fps)
    expect(states).toHaveLength(360)
    return states
  }
  expect(replay(30)).toEqual(replay(60))
  expect(replay(120)).toEqual(replay(60))
})

it('uses active wall time for the map, pause, movement and overload on the fixed clock', () => {
  let ms = 0
  const g = new Game(course, null, () => ms)
  const rt = new Runtime()
  rt.add({
    id: 'sim',
    tick({ dt }) {
      g.fixed(walk, dt)
    },
  })
  rt.start()
  const frame = (at: number) => rt.frame((ms = at))
  g.toggleMap()
  frame(0)
  for (let i = 1; i <= 240; i++) frame((i * 1000) / 60)
  expect(g.pose).toEqual(course.start)
  g.toggleMap()
  for (let i = 1; i <= 180; i++) frame(4000 + (i * 1000) / 60)
  g.pause()
  rt.pause()
  const position = { ...g.pose }
  frame(17000)
  expect(g.pose).toEqual(position)
  rt.resume()
  g.resume()
  frame(17000)
  for (let i = 1; i <= 120; i++) frame(17000 + (i * 1000) / 60)
  expect([g.maps, g.elapsed]).toEqual([1, 9000])
  expect(g.pose.z).toBeCloseTo(24.92, 1)
  const before = g.pose.z
  expect(frame(20000).droppedMs).toBeCloseTo((1000 * 55) / 60)
  expect(before - g.pose.z).toBeLessThan(0.26)
  expect(g.elapsed).toBe(10000)
})

it('does not simulate time before the very first movement on a stalled browser frame', () => {
  let ms = 0
  const g = new Game(course, null, () => ms)
  const rt = new Runtime()
  rt.add({
    id: 'sim',
    tick({ dt }) {
      g.fixed(walk, dt)
    },
  })
  rt.start()
  rt.frame(0)
  rt.frame((ms = 500))
  expect(g.elapsed).toBe(0)
  expect(g.pose).toEqual(course.start)
  rt.frame((ms += 50))
  expect(g.elapsed).toBe(50)
  expect(course.start.z - g.pose.z).toBeGreaterThan(0)
})
