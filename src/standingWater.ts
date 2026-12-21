import { random } from './levels'

// One description of the depression in the Tunnels classic. Keep the patch
// limits, individual low spots and texture samples shared by CPU and shader.
export const waterPatch = [18.14, 22.20, 4.3, 5.55] as const
const center = [20.3, 24.93] as const
const lobes = [
  // Offset X/Z and radii X/Z in metres.
  [0, 0, 1.37, 1.52],
  [0.34, 1.17, 0.65, 0.69],
  [-0.45, -1.23, 0.73, 0.65],
  [1.15, -0.67, 0.51, 0.42],
  [-1.18, 0.79, 0.36, 0.3],
  [-0.68, 1.48, 0.23, 0.14],
  [0.75, -1.49, 0.26, 0.17],
  [-1.16, 1.43, 0.13, 0.09],
  [0.22, 1.86, 0.31, 0.19],
  [0.88, 1.73, 0.18, 0.08],
  [-0.33, 1.99, 0.12, 0.06],
  [0.97, 2.14, 0.21, 0.105],
] as const

let grain: Uint8Array | undefined
export function waterGrain() {
  if (!grain) {
    const rand = random(2308)
    grain = Uint8Array.from({ length: 256 * 256 * 2 }, () => rand() * 256)
  }
  return grain
}

// Reproduce the RG texture's wrapping and bilinear filtering. Every texel is
// centred at a half-integer; UV = p / 256 in the shader.
function noise(x: number, z: number, freq: number, channel: number) {
  const data = waterGrain()
  const u = x * freq - 0.5, v = z * freq - 0.5
  const i = Math.floor(u), j = Math.floor(v)
  const fu = u - i, fv = v - j
  const a = 2 * (i & 255) + channel, b = 2 * ((i + 1) & 255) + channel
  const c = 512 * (j & 255), d = 512 * ((j + 1) & 255)
  const top = data[c + a] * (1 - fu) + data[c + b] * fu
  const bottom = data[d + a] * (1 - fu) + data[d + b] * fu
  return (top * (1 - fv) + bottom * fv) / 255 - 0.5
}

/** Optical waterline before anti-aliasing; independent of resolution and quality. */
export function inWaterFilm(x: number, z: number) {
  const u = (x - waterPatch[0]) / waterPatch[2], v = (z - waterPatch[1]) / waterPatch[3]
  if (Math.min(u, 1 - u, v, 1 - v) < 0.27 / 6) return false
  x -= center[0]
  z -= center[1]
  const grainX = noise(x, z, 14, 0), gritZ = noise(x, z, 76, 1)
  const qx = x + 0.49 * noise(x, z, 1.87, 0) + 0.21 * noise(x, z, 5.3, 0) + 0.085 * grainX + 0.023 * noise(x, z, 76, 0)
  const qz = z + 0.49 * noise(x, z, 1.87, 1) + 0.21 * noise(x, z, 5.3, 1) + 0.085 * noise(x, z, 14, 1) + 0.023 * gritZ
  let edge = Infinity
  for (const [cx, cz, rx, rz] of lobes) {
    edge = Math.min(edge, (Math.hypot((qx - cx) / rx, (qz - cz) / rz) - 1) * Math.min(rx, rz))
  }
  return edge <= 0 || 0.245 + 0.52 * grainX + 0.21 * gritZ + 0.46 * Math.max(0, edge - 0.11) <= 0
}

export const waterline = /* glsl */ `
  vec2 p = point - vec2(${center});
  vec2 grain = noiseAt(p * 14.);
  vec2 grit = noiseAt(p * 76.);
  vec2 q = p + .49*noiseAt(1.87*p) + .21*noiseAt(5.3*p) + .085*grain + .023*grit;
  float edge = 10.;
  ${lobes.map(([x, z, rx, rz]) =>
    `edge = min(edge,lobe(q-vec2(${x},${z}),vec2(${rx},${rz})));`).join('\n  ')}
  edge = min(edge, .245 + .52*grain.x + .21*grit.y + .46*max(0.,edge-.11));
  float border = min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  edge = max(edge,.27 - 6.*border);
`
