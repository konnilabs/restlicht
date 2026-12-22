import type { Point } from './campaign'

// Shared by the campaign generator and the integrated classic copy room.
// Local +Z points towards the cabinet doors.
export function archiveMount(cabinet: Point & { yaw: number }): Point {
  const c = Math.cos(cabinet.yaw), s = Math.sin(cabinet.yaw)
  return { x: cabinet.x - 0.43 * c + 0.13 * s, z: cabinet.z + 0.43 * s + 0.13 * c }
}
