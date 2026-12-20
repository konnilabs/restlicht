// Run with node tools/mug-logo.mjs. No game assets are written to public/.
import { mkdir, writeFile } from 'node:fs/promises'
import { PNG } from 'pngjs'
import { Color } from 'three'
import { mugMark } from '../src/mug.ts'

const dir = new URL('../art/marketing/', import.meta.url)
await mkdir(dir, { recursive: true })
const { radius, pitch, halfWidth, halfHeight, step, ink } = mugMark
const color = new Color(...ink).getHexString()
// All edges lie on this grid, so rasterising needs no rounding of proportions.
const px = (metres) => Math.round(metres * 125000)
const width = px(2 * (radius * pitch + halfWidth))
const height = px(2 * (halfHeight + radius * step))
const png = new PNG({ width, height, fill: true })
const rgba = Buffer.from(color + 'ff', 'hex')
const rects = []
for (let i = 0; i <= 2 * radius; i++) {
  const x = px(i * pitch), y = px(i * step), w = px(2 * halfWidth), h = height - 2 * y
  rects.push(`  <rect x="${x}" y="${y}" width="${w}" height="${h}"/>`)
  for (let row = y; row < y + h; row++) {
    const start = 4 * (width * row + x)
    png.data.fill(rgba, start, start + 4 * w)
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="#${color}">
  <title>RESTLICHT · Tassenlogo</title>
${rects.join('\n')}
</svg>
`
await writeFile(new URL('RESTLICHT-Tassenlogo.svg', dir), svg)
await writeFile(new URL('RESTLICHT-Tassenlogo.png', dir), PNG.sync.write(png))
