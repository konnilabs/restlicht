import { random } from './levels'
import type { StepProfile } from '@engine/materials'
import { floorSounds, stepProfile, surfaceAt } from './materials'
import type { Level, Place, Pose } from './types'

const rate = 24000
const banks = new WeakMap<BaseAudioContext, Map<StepProfile, AudioBuffer[]>>()

// Pressure at the heel, weight transfer to the toe, then a short sole scuff.
// Carpet muffles the attack. Terrazzo produces a crisp tap, concrete a rough
// release. No echo or spatial filter shared with the distant passage sounds.
function synth(ctx: BaseAudioContext, profile: StepProfile, index: number) {
  const rand = random(73015 + index * 7919)
  const buffer = ctx.createBuffer(1, Math.round(0.24 * rate), rate)
  const pcm = buffer.getChannelData(0)
  const { grain, attackMs, ringHz, splash } = profile
  const roll = 0.052 + rand() * 0.023
  const body = 2 * Math.PI * (82 + 17 * rand())
  const resonance = ringHz ? 2 * Math.PI * ringHz * (0.985 + 0.03 * rand()) : 0
  // Three small, upward-chirping droplets after the sole displaces water.
  const drops = splash ? [0.02, 0.056, 0.104].map(start => ({
    at: start + 0.015 * rand(), pitch: 2 * Math.PI * (470 + 590 * rand()),
  })) : []
  const pulse = (t: number, attack: number, decay: number) =>
    t > 0 ? Math.min(1, t / attack) * Math.exp(-t / decay) : 0
  let low = 0,
    mid = 0,
    high = 0,
    dc = 0,
    peak = 0
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate,
      u = t - roll
    const noise = rand() * 2 - 1
    low += 0.055 * (noise - low)
    mid += 0.23 * (noise - mid)
    high += 0.69 * (noise - high)
    const heel = pulse(t, attackMs / 1000, 0.037)
    const toe = pulse(u, 0.005, 0.025)
    const tap = pulse(t, 0.0014, 0.009) + 0.55 * pulse(u, 0.002, 0.011)
    const pressure =
      heel * (0.18 * Math.sin(body * t) + 1.65 * low) + toe * (0.1 * Math.sin(body * 1.23 * u) + 1.07 * low)
    const brush = pulse(t - roll * 0.43, 0.042, 0.063) * profile.brush
    const bite = grain * tap * (high - low)
    let sample = pressure + bite + (brush + 0.25 * heel) * (mid - low)
    if (ringHz) {
      // The short impact excites two inharmonic modes of the metal grate.
      const ring = pulse(t, 0.0015, 0.058) + 0.35 * pulse(u, 0.002, 0.037)
      sample += ring * (0.21 * Math.sin(resonance * t) + 0.086 * Math.sin(2.69 * resonance * t))
    }
    if (splash) {
      const spray = pulse(t, 0.013, 0.034) + 0.52 * pulse(u, 0.021, 0.041)
      sample += splash * spray * (high - mid)
      for (const drop of drops) {
        const age = t - drop.at
        if (age > 0) sample += splash * 0.16 * pulse(age, 0.002, 0.012) * Math.sin(drop.pitch * age * (1 + 8 * age))
      }
    }
    dc += 0.012 * (sample - dc)
    pcm[i] = (sample - dc) * Math.min(1, (pcm.length - i - 1) / 480)
    peak = Math.max(peak, Math.abs(pcm[i]))
  }
  const scale = profile.peak / peak
  for (let i = 0; i < pcm.length; i++) pcm[i] *= scale
  return buffer
}

export function createFootsteps(ctx: BaseAudioContext, level: Level | Place, output: AudioNode) {
  const bank = banks.get(ctx) ?? new Map<StepProfile, AudioBuffer[]>()
  banks.set(ctx, bank)
  // Prepare all local variants once on entry, never while rendering a footfall.
  const profiles = floorSounds(level)
  for (const profile of profiles) {
    if (!bank.has(profile)) bank.set(profile, Array.from({ length: 5 }, (_, i) => synth(ctx, profile, i)))
  }
  const active = new Map<AudioBufferSourceNode, GainNode>()
  const rand = random(21537)
  let index = 0

  function reset() {
    index = 0
    for (const [voice, volume] of active) {
      // A tiny release avoids an abrupt discontinuity if paused mid-impact.
      volume.gain.setTargetAtTime(0, ctx.currentTime, 0.002)
      voice.stop(ctx.currentTime + 0.012)
    }
    active.clear()
  }

  function play(crouch: number, at?: Pick<Pose, 'x' | 'z'>) {
    const profile = at && typeof level !== 'string' ? stepProfile(surfaceAt(level, at.x, at.z)) : profiles[0]
    const samples = bank.get(profile)!
    const side = index % 2 ? 1 : -1
    const source = ctx.createBufferSource()
    const volume = ctx.createGain()
    const pan = ctx.createStereoPanner()
    source.buffer = samples[index++ % samples.length]
    source.playbackRate.value = 0.965 + rand() * 0.07 - crouch * 0.06
    volume.gain.value = (0.88 + rand() * 0.12) * (1 - 0.65 * crouch)
    pan.pan.value = side * (0.085 + rand() * 0.03)
    source.connect(volume).connect(pan).connect(output)
    active.set(source, volume)
    source.onended = () => {
      active.delete(source)
      source.disconnect()
      volume.disconnect()
      pan.disconnect()
    }
    source.start()
  }
  return { play, reset }
}
