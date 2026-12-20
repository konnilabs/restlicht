import { expect, test } from 'vitest'
import { readyXTend, createStore, disposeXTend } from '@ccslabs/xtend'
import { RMT_KERNEL_SCHEDULER_SCHEMA } from '@ccslabs/xtend-rmt-kernel'

test('XTend lädt Registry, Kernel, Fabric und Store aus dem Checkout', async () => {
  try {
    expect(RMT_KERNEL_SCHEDULER_SCHEMA).toBeTruthy()
    const host = await readyXTend()
    expect(host.mode).toBe('kernel')
    expect(host.snapshot().status).toBe('booted')
    const store = createStore<{ scene: string }>({ states: [{ id: 'scene', type: 'string', initial: 'office' }] })
    expect(store.getState('scene')).toBe('office')
    store.setState('scene', 'airport')
    await expect.poll(() => store.getState('scene')).toBe('airport')
  } finally {
    disposeXTend()
  }
})
