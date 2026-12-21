import { models } from '../public/assets/models/manifest.json'

// In counter space +Z faces passengers and the speaking side points towards staff.
export function gatemicMount(counter: { x: number; z: number; yaw: number }) {
  const c = Math.cos(counter.yaw), s = Math.sin(counter.yaw)
  return {
    x: counter.x - 0.46 * c + 0.14 * s,
    y: models.counter.anchors.worktop[1],
    z: counter.z + 0.46 * s + 0.14 * c,
  }
}
