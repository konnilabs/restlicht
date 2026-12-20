// Regenerate the browser icon and launcher PNGs with node tools/icons.mjs.
import { writeFile } from 'node:fs/promises'
import { PNG } from 'pngjs'

const dir = new URL('../public/', import.meta.url)
const ink = '0c1012',
  light = 'ffbf53'
const bars = [
  [16, 29],
  [35, 46],
  [51, 61],
  [65, 74],
  [78, 86],
]
const top = (x) => 13 + (x - 16) / 4
const shape = bars.map(([l, r]) => `M${l} ${top(l)}L${r} ${top(r)}V${100 - top(r)}L${l} ${100 - top(l)}Z`).join('')
await writeFile(
  new URL('icon.svg', dir),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="18" fill="#${ink}"/>
  <path fill="#${light}" d="${shape}"/>
</svg>
`
)

async function raster(file, size, scale = 1) {
  const png = new PNG({ width: size, height: size })
  const background = Buffer.from(ink, 'hex'),
    foreground = Buffer.from(light, 'hex')
  const coord = (p) => 50 + ((100 * p) / size - 50) / scale
  // Eight subpixel columns. Integrate the vertical coverage of each lamella exactly.
  for (let x = 0; x < size; x++) {
    const heights = []
    for (let i = 0; i < 8; i++) {
      const px = coord(x + (i + 0.5) / 8)
      if (bars.some(([l, r]) => px >= l && px < r)) {
        heights.push(top(px))
      }
    }
    for (let y = 0; y < size; y++) {
      const lo = coord(y),
        hi = coord(y + 1)
      let coverage = 0
      for (const edge of heights) {
        coverage += Math.max(0, Math.min(hi, 100 - edge) - Math.max(lo, edge)) / (hi - lo) / 8
      }
      const offset = (y * size + x) * 4
      for (let c = 0; c < 3; c++) {
        png.data[offset + c] = Math.round(background[c] * (1 - coverage) + foreground[c] * coverage)
      }
      png.data[offset + 3] = 255
    }
  }
  await writeFile(new URL(file, dir), PNG.sync.write(png))
}

await raster('icon-192.png', 192)
await raster('icon-512.png', 512)
await raster('icon-maskable.png', 512, 0.76)
