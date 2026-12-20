import { afterEach, expect, it, vi } from 'vitest'
import { frames } from '@engine/browser'

afterEach(() => {
  vi.unstubAllGlobals()
})

function setup() {
  const pending = new Map<number, FrameRequestCallback>()
  let next = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = next++
    pending.set(id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  const frame = vi.fn()
  const host = frames({ frame })
  function advance(now: number) {
    expect(pending.size).toBe(1)
    const callbacks = [...pending.values()]
    pending.clear()
    callbacks[0](now)
  }
  return { host, frame, pending, advance }
}

it('delivers timestamps and resolves paint waits on the second frame of a single loop', async () => {
  const { host, frame, pending, advance } = setup()
  host.start()
  expect(host.active).toBe(1)
  const painted = vi.fn()
  const wait = host.afterPaint(new AbortController().signal).then(painted)
  advance(10)
  await Promise.resolve()
  expect(painted).not.toHaveBeenCalled()
  advance(26)
  await wait
  expect(painted).toHaveBeenCalledTimes(1)
  expect(frame.mock.calls).toEqual([[10], [26]])
  expect(pending.size).toBe(1)
  host.dispose()
  expect(pending.size).toBe(0)
  expect(host.active).toBe(0)
})

it('settles aborted and outstanding waits without requesting another frame', async () => {
  const { host, pending } = setup()
  const cancel = new AbortController()
  const keep = new AbortController()
  await host.afterPaint(keep.signal)
  host.start()
  const first = host.afterPaint(cancel.signal)
  const second = host.afterPaint(keep.signal)
  cancel.abort()
  await first
  await host.afterPaint(cancel.signal)
  expect(pending.size).toBe(1)
  host.dispose()
  host.dispose()
  await second
  expect(pending.size).toBe(0)
})

it('cancels the queued successor when disposed inside a frame', () => {
  const { host, frame, pending, advance } = setup()
  host.start()
  frame.mockImplementationOnce(() => host.dispose())
  advance(12)
  expect(pending.size).toBe(0)
})
