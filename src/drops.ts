// Seconds from the start of each loop, before playback-rate conversion.
export const recording = { onsets: [0.16, 3.275, 4.764, 7.97, 10.02], duration: 13.35, rate: 0.82 }
export const synthetic = { onsets: [0.7, 2.45, 2.83, 4.68, 7.63, 9.91], duration: 12, rate: 1 }

export type DropClock = { loop: typeof recording; readonly time: number }

export function dropAge(loop: typeof recording, time: number, index: number) {
  const phase = (time * loop.rate) % loop.duration
  const delta = phase - loop.onsets[index]
  return (delta < 0 ? delta + loop.duration : delta) / loop.rate
}
