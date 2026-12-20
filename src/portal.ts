import type { Kit } from './kit'

// The GLB contains the frame, recessed light blades and opaque backplate.
// Only the depth of the wall returns depends on the map's exit setback.
export function exitSurround(k: Kit) {
  const { x, z } = k.level.exit
  const rear = 0.095,
    front = z - 0.245
  const mid = (rear + front) / 2,
    depth = front - rear
  for (const sign of [-1, 1]) k.box(x + sign * 1.305, 1.29, mid, 0.17, 2.58, depth, 0x223337)
  k.box(x, 2.65, mid, 2.78, 0.14, depth, 0x384751)
  k.label('A U S G A N G', x, 2.56, z + 0.144, 1.14, 0.166, 0, '#112729', '#c9fff1', 1.25)
}
