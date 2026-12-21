/** Display presets. Their choice never changes the simulation or audio. */
export const qualities = ['Sparsam', 'Hoch', 'Ultra'] as const
export type Quality = (typeof qualities)[number]

/** Per-view limits in physical pixels. A zero shadow size disables the depth pass. */
export const profiles = {
  Sparsam: { scale: 0.73, pixels: 2350000, maxDpr: 1.6, shadowSize: 0, reflectionSize: 320, samples: 0, bloom: 0 },
  Hoch: { scale: 1, pixels: 2350000, maxDpr: 1.6, shadowSize: 1024, reflectionSize: 768, samples: 2, bloom: 0.27 },
  Ultra: { scale: 1, pixels: 4147200, maxDpr: 2, shadowSize: 2048, reflectionSize: 1280, samples: 4, bloom: 0.32 },
} as const

/** Keep the persisted preference intact when a particular GPU lacks float targets. */
export function effectiveQuality(preference: Quality, hdr: boolean, maxTextureSize: number): Quality {
  if (preference === 'Ultra' && (!hdr || maxTextureSize < profiles.Ultra.shadowSize)) return 'Hoch'
  return preference
}

/** Limit render resolution independently of CSS dimensions. */
export function renderScale(quality: Quality, w: number, h: number, dpr: number) {
  const { scale, pixels, maxDpr } = profiles[quality]
  return Math.min(dpr, Math.sqrt(pixels / Math.max(1, w * h)), maxDpr) * scale
}
