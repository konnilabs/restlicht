import { expect, it } from 'vitest'
import { Runtime } from '@engine/core'

it('validates the whole registration order before acquiring anything', () => {
  for (const id of ['late', 'early']) {
    let calls = 0
    const rt = new Runtime()
    rt.add({
      id: 'early',
      start() {
        calls++
      },
    }).add({ id, dependsOn: ['late'] })
    expect(() => rt.start()).toThrow()
    expect(calls).toBe(0)
  }
})
it('rolls back the failing system too and continues past cleanup errors', () => {
  const calls: string[] = []
  const rt = new Runtime()
  for (const id of ['a', 'b', 'c', 'd'])
    rt.add({
      id,
      start() {
        calls.push(id)
        if (id === 'c') throw Error('load')
      },
      dispose() {
        calls.push('-' + id)
        if (id === 'b') throw Error('release')
      },
    })
  expect(() => rt.start()).toThrow(AggregateError)
  rt.dispose()
  expect(calls).toEqual(['a', 'b', 'c', '-c', '-b', '-a'])
})
it('isolates concurrent and consecutive instances and disposes once', () => {
  const calls: string[] = []
  function run(id: string) {
    const rt = new Runtime().add({
      id: 'scene',
      start() {
        calls.push(id)
      },
      dispose() {
        calls.push('-' + id)
      },
    })
    rt.start()
    return rt
  }
  const a = run('A'),
    b = run('B')
  a.pause()
  expect(b.paused).toBe(false)
  a.dispose()
  a.dispose()
  b.dispose()
  run('A').dispose()
  expect(calls).toEqual(['A', 'B', '-A', '-B', 'A', '-A'])
})
it('buffers deltas and actions once, keeps axes, resets and drains controls even on pause', () => {
  const rt = new Runtime<'use', 'left', 'mouse', 'pause' | 'resume'>()
  const log: string[] = []
  rt.add({
    id: 'sim',
    control(c) {
      log.push(c)
      if (c === 'pause') {
        rt.pause()
        rt.action('use')
        rt.hold('left', 1)
        rt.delta('mouse', 4)
        rt.control('resume')
      } else rt.resume()
    },
  }).add({
    id: 'ui',
    control(c) {
      log.push('ui ' + c)
    },
  })
  rt.start()
  rt.action('use')
  rt.delta('mouse', 1)
  rt.delta('mouse', 2)
  rt.hold('left', 1)
  expect(rt.consume()).toEqual({ actions: ['use'], held: { left: 1 }, deltas: { mouse: 3 } })
  expect(rt.consume()).toEqual({ actions: [], held: { left: 1 }, deltas: {} })
  rt.control('pause')
  expect(log).toEqual(['pause', 'ui pause', 'resume', 'ui resume'])
  expect(rt.consume()).toEqual({ actions: [], held: {}, deltas: {} })
})

it('retains a half step, reports three missing intervals and consumes events exactly once', () => {
  const rt = new Runtime<string, 'forward', 'yaw'>()
  const log: unknown[] = []
  rt.add({
    id: 'sim',
    tick({ actions, held, deltas }) {
      log.push([actions, held.forward, deltas.yaw])
    },
  })
  rt.start()
  rt.frame(0)
  rt.hold('forward', 1)
  rt.action('click')
  rt.delta('yaw', 2)
  expect(rt.frame(7).steps).toBe(0)
  rt.delta('yaw', 3)
  const frame = rt.frame((8.5 * 1000) / 60)
  expect(frame.steps).toBe(5)
  expect(frame.droppedMs).toBeCloseTo(50, 9)
  expect(frame.alpha).toBeCloseTo(0.5, 9)
  expect(log).toEqual([[['click'], 1, 5], ...Array(4).fill([[], 1, undefined])])
  rt.pause()
  rt.action('click')
  rt.frame(10000)
  rt.resume()
  expect(rt.frame(20000).steps).toBe(0)
  expect(rt.frame(20017).steps).toBe(1)
  expect(log.at(-1)).toEqual([[], undefined, undefined])
})
it('supports configurable clocks and does not continue a batch across a pause', () => {
  const rt = new Runtime({ hz: 10, maxSteps: 3 })
  rt.add({
    id: 'one',
    tick() {
      rt.pause()
    },
  })
  rt.start()
  rt.frame(0)
  expect(rt.frame(500)).toMatchObject({ steps: 1, droppedMs: 200 })
  expect(() => new Runtime({ hz: 0 })).toThrow()
  expect(() => new Runtime({ maxSteps: 1.5 })).toThrow()
})
