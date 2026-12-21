import type { Options } from './types'
export type Slider = 'fov' | 'bob' | 'sensitivity'
export const sliders = {
  fov: { name: 'Sichtfeld (FOV)', min: 50, max: 110, step: 1 },
  bob: { name: 'Schrittbewegung (Bobbing)', min: 0, max: 100, step: 1 },
  sensitivity: { name: 'Blickempfindlichkeit', min: 0.25, max: 2.5, step: 0.05 },
}
export function display(key: Slider, v: number) {
  return key === 'bob' ? (v === 0 ? 'Aus' : v + ' %') : key === 'fov' ? v + '°' : Math.round(v * 100) + ' %'
}
export function defaults(): Options {
  return {
    quality: matchMedia('(pointer:coarse)').matches ? 'Sparsam' : 'Hoch',
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    fov: innerHeight > innerWidth ? 82 : 70,
    bob: 0,
    sensitivity: 1,
    sound: true,
    footsteps: true,
    developer: false,
  }
}
export const settingsKey = 'restlicht:settings:v1'
export function preferences() {
  const o = defaults()
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}')
    for (const key of ['sound', 'footsteps', 'developer', 'calm'] as const)
      if (typeof saved[key] === 'boolean') o[key] = saved[key]
    if (saved.quality === 'Hoch' || saved.quality === 'Sparsam' || saved.quality === 'Ultra') o.quality = saved.quality
    for (const key of Object.keys(sliders) as Slider[]) {
      const { min, max } = sliders[key]
      if (Number.isFinite(saved[key])) o[key] = Math.max(min, Math.min(max, saved[key]))
    }
  } catch {
    /* Local settings may be unavailable in private mode. */
  }
  return o
}
