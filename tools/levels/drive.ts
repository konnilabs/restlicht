import type { Pose } from '../../src/types'
import { Game, SPEED } from '../../src/sim'
import type { CampaignLevel } from '../../src/campaign'
import type { Analysis } from './analyzer'
import { distance } from './analyzerNavigation'

// Test input only. Read the pose, steer with ordinary movement axes, and let
// Game.step own all integration, contact resolution, timing and goal detection.
export function drive(
  level: CampaignLevel,
  analysis: Analysis,
  observe?: (pose: Readonly<Pose>, time: number) => void
) {
  const ms = 25
  const crouched = analysis.duckSegments.length > 0
  const route = analysis.route
  const threshold = route.at(-1)!
  const targets = [...route.slice(1), { x: threshold.x, z: threshold.z - 0.09 }]
  let clock = 0,
    frames = 0,
    i = 0,
    length = 0,
    vx = 0,
    vz = 0
  const game = new Game(level, null, () => clock)
  const { pose } = game
  const maxMs = ((analysis.length / SPEED) * 2.4 + targets.length * 2 + 5) * 1000
  while (game.mode === 'play' && clock <= maxMs) {
    const { x, z, yaw } = pose
    while (i + 1 < targets.length && distance(pose, targets[i]) < 0.015) i++
    const dx = targets[i].x - x,
      dz = targets[i].z - z
    // Brake before each waypoint using velocity measured from the last frame.
    const ux = 10 * dx - 0.8 * vx,
      uz = 10 * dz - 0.8 * vz
    const scale = 1 / Math.max(SPEED, Math.hypot(ux, uz))
    const angle = Math.atan2(dx, -dz) + yaw
    const lookX = Math.max(-0.08, Math.min(0.08, Math.atan2(Math.sin(angle), Math.cos(angle))))
    const c = Math.cos(yaw - lookX),
      s = Math.sin(yaw - lookX)
    const forward = -(ux * s + uz * c) * scale,
      right = (ux * c - uz * s) * scale
    game.step({ forward, right, lookX, lookY: 0, turn: 0, crouch: crouched }, clock)
    observe?.(pose, clock)
    const travel = Math.hypot(pose.x - x, pose.z - z)
    if (!(travel <= (SPEED * ms) / 1000 + 0.001))
      throw Error(level.campaign.id + ' / Unplausibler Bewegungsschritt bei ' + x + ', ' + z)
    length += travel
    vx = ((pose.x - x) * 1000) / ms
    vz = ((pose.z - z) * 1000) / ms
    clock += ms
    frames++
  }
  if (game.mode !== 'result') {
    throw Error(
      level.campaign.id +
        ' / Kein Zieleintritt bei Wegpunkt ' +
        (i + 1) +
        '/' +
        targets.length +
        ' (' +
        pose.x.toFixed(3) +
        ', ' +
        pose.z.toFixed(3) +
        ')'
    )
  }
  return { durationMs: game.elapsed, length, frames, waypoints: targets.length, crouched }
}
