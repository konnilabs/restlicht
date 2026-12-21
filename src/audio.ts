import { random } from './levels'
import { createFootsteps } from './footsteps'
import { recording as drops, synthetic, type DropClock } from './drops'
import { blocked } from './light'
import type { Level, Pose } from './types'

// The procedural bed and point source play immediately and also work without
// the local field recordings. All synthesis runs on entry, outside the render loop.
const HZ = 22050
const SECONDS = synthetic.duration
const TAU = 2 * Math.PI

function synth(ctx: AudioContext, level: Level, local: boolean) {
  const buffer = ctx.createBuffer(1, HZ * SECONDS, HZ)
  const data = buffer.getChannelData(0)
  const rng = random(level.seed + Number(local))
  const root = { office: 50, airport: 39, tunnels: 62 }[level.id]
  let low = 0,
    mid = 0,
    air = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / HZ,
      phase = TAU * t,
      cycle = phase / SECONDS
    // Three overlapping bands of filtered noise.
    const white = 2 * rng() - 1
    low += 0.023 * (white - low)
    mid += 0.099 * (white - mid)
    air += 0.35 * (white - air)
    const wind = 0.7 * low + 0.27 * (mid - low) + 0.07 * (air - mid)
    let value: number
    if (!local) {
      const motor = 0.04 * Math.sin(root * phase) + 0.015 * Math.sin((2 * root + 0.5) * phase)
      const breath = 0.67 + 0.11 * Math.sin(2 * cycle) + 0.05 * Math.sin(5 * cycle)
      value = breath * (motor + (level.id === 'tunnels' ? 0.62 : 1) * wind)
    } else if (level.id === 'office') {
      // Transformer and the quiet oscillation of a fan in the copier.
      value =
        0.084 * Math.sin(100 * phase) +
        0.03 * Math.sin(200 * phase) +
        (0.66 + 0.25 * Math.sin(5 * cycle)) * (mid + 0.035 * Math.sin(151 * phase))
    } else if (level.id === 'airport') {
      // A low rolling crescendo outside the glazing, with a slow downward pitch bend.
      const swell = (1 - Math.cos(cycle)) * 0.5
      value = (0.23 + swell) * (1.3 * low + wind + 0.05 * Math.sin(84 * phase + 21 * Math.sin(cycle)))
    } else {
      value = 0.16 * (air - mid) + 0.22 * wind
    }
    data[i] = value * Math.min(1, i / 256, (data.length - i - 1) / 256)
  }
  if (local && level.id === 'tunnels') {
    // Water drops ring at different pitches. Repeat the attack at diminishing
    // amplitudes to mimic a few early reflections off the concrete shaft.
    for (const onset of synthetic.onsets) {
      const frequency = 670 + 580 * rng()
      for (let i = 0; i < HZ / 2; i++) {
        const t = i / HZ,
          offset = Math.round(HZ * onset) + i
        const envelope = Math.min(1, 850 * t) * Math.exp(-34 * t)
        const drop = 0.36 * envelope * Math.sin(TAU * frequency * (t + 1.95 * t * t))
        data[offset] += drop
        data[offset + 1544] += 0.36 * drop
        data[offset + 4145] += 0.17 * drop
        data[offset + 7012] += 0.08 * drop
      }
    }
  }
  return buffer
}

function createMix(ctx: AudioContext, level: Level) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const footsteps = createFootsteps(ctx, level, master)
  const pan = ctx.createStereoPanner()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  gain.gain.value = 0
  filter.connect(gain).connect(pan).connect(master)

  const load = new AbortController()
  const sources: AudioBufferSourceNode[] = []
  let dropClock: DropClock | undefined
  function loop(audio: AudioBuffer, output: AudioNode, amount: number, timing?: typeof drops) {
    const source = ctx.createBufferSource()
    const volume = ctx.createGain()
    volume.gain.value = 0
    volume.gain.setTargetAtTime(amount, ctx.currentTime, 0.24)
    source.buffer = audio
    source.loop = true
    source.playbackRate.value = timing?.rate ?? 1
    source.connect(volume).connect(output)
    const start = ctx.currentTime
    source.start(start)
    if (timing) dropClock = { loop: timing, get time() { return ctx.currentTime - start } }
    sources.push(source)
    return volume.gain
  }
  function recording(name: string, ready: (audio: AudioBuffer) => void) {
    void fetch(`/audio/${name}.flac`, { signal: load.signal })
      .then(async (response) => {
        if (!response.ok) return
        const audio = await ctx.decodeAudioData(await response.arrayBuffer())
        if (!load.signal.aborted) ready(audio)
      })
      .catch(() => {
        /* Keep the procedural mix on fetch/decoder failure. */
      })
  }

  const bed = loop(synth(ctx, level, false), master, 1)
  const spot = loop(synth(ctx, level, true), filter, level.id === 'airport' ? 0.2 : 0.48,
    level.id === 'tunnels' ? synthetic : undefined)
  recording(level.id, (audio) => {
    loop(audio, master, { office: 0.79, airport: 0.59, tunnels: 0.57 }[level.id])
    bed.setTargetAtTime(0.23, ctx.currentTime, 0.3)
  })

  let echo: AudioBufferSourceNode | undefined
  let direction: StereoPannerNode | undefined
  if (level.id === 'tunnels') {
    recording('drops', (audio) => {
      loop(audio, filter, 0.4, drops)
      spot.setTargetAtTime(0, ctx.currentTime, 0.24)
    })
    recording('steps', (audio) => {
      // Short fragments from the far passage separated by long, irregular silences.
      // Scheduling uses the audio clock so the gaps freeze when paused, too.
      const rng = random(level.seed + 11)
      const spatial = (direction = ctx.createStereoPanner())
      spatial.connect(master)
      function distantSteps(wait: number) {
        if (load.signal.aborted) return
        const source = (echo = ctx.createBufferSource())
        source.buffer = audio
        source.playbackRate.value = 0.82 + 0.1 * rng()
        const volume = ctx.createGain()
        volume.gain.value = 0.68 + 0.1 * rng()
        source.connect(volume).connect(spatial)
        source.onended = () => {
          source.disconnect()
          distantSteps(16 + 14 * rng())
        }
        source.start(ctx.currentTime + wait)
      }
      distantSteps(5.5)
    })
  }
  const legacy = {
    office: { x: 9.35, z: 8.83, range: 3.8 },
    airport: { x: 29.7, z: 24, range: 14 },
    tunnels: { x: 20.7, z: 24.6, range: 5.6 },
  }[level.id]
  // Keep the near-field layer attached to an actual fixture or opening after a layout change.
  const campaign = level.campaign
  let anchors: { x: number; z: number }[] = [legacy]
  if (campaign) {
    if (level.id === 'airport') {
      anchors = level.walls
        .filter((w) => 'surface' in w && w.surface === 'window')
        .map((w) => ({ x: w.x - w.w / 2 - 0.01, z: w.z }))
    } else {
      const model = level.id === 'office' ? 'copier' : 'condensate'
      anchors = campaign.instances.filter((i) => i.model === model)
    }
    if (!anchors.length) anchors = campaign.rooms.filter((r) => r.landmark)
    if (!anchors.length) anchors = [level.start]
  }
  const steps = campaign?.instances.find((i) => i.model === 'pump') ?? (campaign ? level.exit : { x: 2.3, z: 18.6 })
  return {
    level,
    anchors,
    range: legacy.range,
    steps,
    footsteps,
    master,
    pan,
    gain,
    filter,
    get drops() {
      return dropClock
    },
    get stepsPan() {
      return direction?.pan
    },
    stop() {
      load.abort()
      footsteps.reset()
      if (echo) {
        echo.onended = null
        echo.stop()
        echo.disconnect()
      }
      direction?.disconnect()
      for (const source of sources) source.stop()
      for (const node of [...sources, pan, gain, filter, master]) node.disconnect()
    },
  }
}

export class Soundscape {
  private ctx?: AudioContext
  private mix?: ReturnType<typeof createMix>
  private active = false
  private sleep?: number
  private nextUpdate = 0

  get drops() {
    return this.active ? this.mix?.drops : undefined
  }

  /** Unlock the context in the original click, before a selected map is fetched. */
  unlock() {
    if (typeof AudioContext === 'undefined') return
    window.clearTimeout(this.sleep)
    try {
      const ctx = (this.ctx ??= new AudioContext())
      void ctx.resume().catch(() => {})
    } catch {
      this.dispose()
    }
  }

  enable(level: Level) {
    this.unlock()
    const ctx = this.ctx
    if (!ctx) return
    try {
      if (this.mix?.level !== level) {
        this.mix?.stop()
        this.mix = createMix(ctx, level)
      }
      this.active = true
      this.nextUpdate = 0
      this.mix.master.gain.setTargetAtTime(0.22, ctx.currentTime, 0.12)
      this.update(level.start)
    } catch {
      this.dispose()
    }
  }

  silence() {
    if (!this.ctx) return
    window.clearTimeout(this.sleep)
    this.active = false
    this.mix?.footsteps.reset()
    this.mix?.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.026)
    this.sleep = window.setTimeout(() => {
      if (!this.active) void this.ctx?.suspend().catch(() => {})
    }, 200)
  }

  footstep(crouch: number, at?: Pick<Pose, 'x' | 'z'>) {
    if (this.active && this.ctx?.state === 'running') this.mix?.footsteps.play(crouch, at)
  }

  update(pose: Pose) {
    if (!this.active || !this.ctx || !this.mix) return
    const t = this.ctx.currentTime
    if (t < this.nextUpdate) return
    this.nextUpdate = t + 0.04
    const { level, anchors, range, pan, gain, filter, steps, stepsPan } = this.mix
    let position = anchors[0], nearest = Infinity
    for (const a of anchors) {
      const d = (a.x - pose.x) ** 2 + (a.z - pose.z) ** 2
      if (d < nearest) {
        nearest = d
        position = a
      }
    }
    const dx = position.x - pose.x,
      dz = position.z - pose.z
    const distance = Math.hypot(dx, dz)
    const right = dx * Math.cos(pose.yaw) - dz * Math.sin(pose.yaw)
    const behindWall = blocked(level.walls, pose.x, pose.z, position.x, position.z)
    const falloff = 1 / (1 + (distance / range) ** 2)
    gain.gain.setTargetAtTime(falloff * (behindWall ? 0.28 : 1), t, 0.1)
    const cutoff = level.id === 'airport' ? 920 : level.id === 'office' ? 1800 : 5800
    filter.frequency.setTargetAtTime(behindWall ? 460 : cutoff, t, 0.1)
    pan.pan.setTargetAtTime((0.85 * right) / Math.max(distance, 1), t, 0.045)
    if (stepsPan) {
      const x = steps.x - pose.x,
        z = steps.z - pose.z
      const side = x * Math.cos(pose.yaw) - z * Math.sin(pose.yaw)
      stepsPan.setTargetAtTime((0.64 * side) / Math.max(Math.hypot(x, z), 1), t, 0.12)
    }
  }

  dispose() {
    this.active = false
    window.clearTimeout(this.sleep)
    this.mix?.stop()
    void this.ctx?.close().catch(() => {})
    this.mix = this.ctx = undefined
  }
}
