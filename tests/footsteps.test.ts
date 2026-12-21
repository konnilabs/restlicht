import { afterEach, describe, expect, it, vi } from 'vitest'
import { Soundscape } from '../src/audio'
import { createFootsteps } from '../src/footsteps'
import { levels } from '../src/levels'

// Inspect the actual samples, stereo/volume graph and lifecycle without a sound
// device. Contexts own their buffers, so tests cannot share cached material.
function rig() {
  const sources: ReturnType<typeof source>[] = []
  const param = () => ({ value: 0, setTargetAtTime: vi.fn() })
  function node() {
    return {
      gain: param(),
      pan: param(),
      frequency: param(),
      connect: vi.fn((next: ReturnType<typeof node>): ReturnType<typeof node> => next),
      disconnect: vi.fn(),
    }
  }
  function source() {
    return {
      ...node(),
      playbackRate: param(),
      buffer: null as AudioBuffer | null,
      start: vi.fn(),
      stop: vi.fn(),
      onended: null as (() => void) | null,
      loop: false,
    }
  }
  const graph = {
    currentTime: 8,
    state: 'running',
    destination: node(),
    createGain: node,
    createStereoPanner: node,
    createBiquadFilter: node,
    resume: async () => {},
    suspend: async () => {},
    close: async () => {},
    createBuffer: vi.fn((_channels: number, size: number, sampleRate: number) => {
      const samples = new Float32Array(size)
      return { sampleRate, getChannelData: () => samples, duration: size / sampleRate }
    }),
    createBufferSource() {
      const s = source()
      sources.push(s)
      return s
    },
  }
  const ctx = graph as unknown as AudioContext
  return { ctx, graph, sources, output: ctx.destination }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Eigene Schritte', () => {
  it('erzeugt kurze, trocken ausklingende Varianten einmal je Boden und Audiokontext', () => {
    const { ctx, graph, output, sources } = rig()
    const texture: number[] = []
    for (const id of ['office', 'airport', 'tunnels'] as const) {
      const steps = createFootsteps(ctx, id, output)
      for (let n = 0; n < 6; n++) steps.play(0)
      const buffers = sources.slice(-6).map((s) => s.buffer!)
      expect(new Set(buffers).size).toBe(5)
      expect(buffers[0]).toBe(buffers[5])
      let power = 0,
        change = 0
      for (const sample of buffers.slice(0, 5)) {
        const pcm = sample.getChannelData(0)
        expect(sample.duration).toBeLessThan(0.26)
        expect(Math.abs(pcm[0])).toBe(0)
        expect(Math.abs(pcm.at(-1)!)).toBe(0)
        expect(Math.max(...pcm.map(Math.abs))).toBeLessThan(0.8)
        for (let i = 1; i < pcm.length; i++) {
          power += pcm[i] ** 2
          change += (pcm[i] - pcm[i - 1]) ** 2
        }
      }
      expect(power).toBeGreaterThan(1)
      texture.push(change / power)
      createFootsteps(ctx, id, output)
    }
    const [carpet, stone, concrete] = texture
    expect(stone).toBeGreaterThan(concrete)
    expect(concrete).toBeGreaterThan(carpet)
    expect(graph.createBuffer).toHaveBeenCalledTimes(15)
  })

  it('wechselt Ohrseite und Tonhöhe, reduziert die Lautstärke beim Ducken und räumt Stimmen ab', () => {
    const { ctx, output, sources } = rig()
    const steps = createFootsteps(ctx, 'tunnels', output)
    expect(sources).toHaveLength(0)
    steps.play(0)
    steps.play(1)
    const [left, right] = sources
    const [normal, quiet] = sources.map((s) => s.connect.mock.calls[0][0])
    expect(quiet.gain.value).toBeLessThan(normal.gain.value * 0.4)
    expect(left.playbackRate.value).not.toBe(right.playbackRate.value)
    const [a, b] = [normal, quiet].map((g) => g.connect.mock.calls[0][0])
    expect(a.pan.value).toBeLessThan(0)
    expect(b.pan.value).toBeGreaterThan(0)
    expect(b.connect).toHaveBeenCalledWith(output)
    left.onended!()
    for (const n of [left, normal, a]) expect(n.disconnect).toHaveBeenCalledOnce()
    steps.reset()
    steps.reset()
    expect(left.stop).not.toHaveBeenCalled()
    expect(right.stop).toHaveBeenCalledExactlyOnceWith(ctx.currentTime + 0.012)
    expect(quiet.gain.setTargetAtTime).toHaveBeenCalledWith(0, ctx.currentTime, 0.002)
  })

  it('beachtet den Hauptton, verwirft Kontakte bei suspendiertem Kontext und stoppt bei Pause', () => {
    vi.useFakeTimers()
    const { graph, sources } = rig()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          return graph
        }
      }
    )
    vi.stubGlobal('fetch', async () => ({ ok: false }))
    const sound = new Soundscape()
    sound.footstep(0)
    expect(sources).toHaveLength(0)
    sound.enable(levels[2])
    expect(sources).toHaveLength(2)
    expect(sources.every((s) => s.loop)).toBe(true)
    graph.state = 'suspended'
    sound.footstep(0)
    expect(sources).toHaveLength(2)
    graph.state = 'running'
    sound.footstep(0)
    expect(sources).toHaveLength(3)
    sound.silence()
    sound.footstep(0)
    expect(sources).toHaveLength(3)
    expect(sources[2].stop).toHaveBeenCalledOnce()
    expect(sources[0].stop).not.toHaveBeenCalled()
    sound.enable(levels[2])
    sound.footstep(1)
    expect(sources).toHaveLength(4)
    sound.dispose()
    expect(sources.every((s) => s.stop.mock.calls.length === 1)).toBe(true)
  })
})

it('wechselt beim selben Lauf die realen Schrittsamples an Pfütze und Ablaufrost', () => {
  const { ctx, graph, sources, output } = rig()
  const level = levels.find(l => l.id === 'tunnels')!
  const steps = createFootsteps(ctx, level, output)
  expect(graph.createBuffer).toHaveBeenCalledTimes(15)
  const profiles = [
    { x: 19.95, z: 30.28 }, // Concrete
    { x: 20.3, z: 24.93 }, // Water
    { x: 20.7, z: 26.9 }, // Grate
  ]
  for (const point of profiles) {
    steps.play(0, point)
    steps.reset() // Compare identical sample indices.
  }
  expect(graph.createBuffer).toHaveBeenCalledTimes(15)
  const [stone, water, steel] = sources.map(s => s.buffer!.getChannelData(0))
  function energy(pcm: Float32Array, hz: number) {
    let a = 0, b = 0
    for (let i = 0; i < pcm.length; i++) {
      const phase = 2 * Math.PI * hz * i / sources[0].buffer!.sampleRate
      a += pcm[i] * Math.sin(phase)
      b += pcm[i] * Math.cos(phase)
    }
    return a * a + b * b
  }
  // Standing water adds a band of spray. Metal rings around 430 Hz.
  expect(energy(steel, 434)).toBeGreaterThan(10 * energy(stone, 434))
  const brightness = (pcm: Float32Array) => {
    let change = 0, power = 0
    for (let i = 1; i < pcm.length; i++) {
      change += (pcm[i] - pcm[i - 1]) ** 2
      power += pcm[i] ** 2
    }
    return change / power
  }
  expect(brightness(water)).toBeGreaterThan(brightness(stone))
})
