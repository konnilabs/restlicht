// Dev-only Vite harness. No camera override or measuring code in the game bundle.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { PNG } from 'pngjs'

const full = process.argv.includes('--all')
const maps = full
  ? [
      ...JSON.parse(readFileSync('public/levels/index.json', 'utf8')).levels.map((x) => x.id),
      'office',
      'airport',
      'tunnels',
    ]
  : ['office-01']
// Optional comparison against a running pre-0.2 engine checkout with the same dev scene.
const before = process.env.AURORA_BASELINE_URL
const dir = '.tmp/aurora/' + (before ? 'reference' : full ? 'measure' : 'smoke')
mkdirSync(dir, { recursive: true })
const server = before
  ? null
  : await createServer({ server: { host: '127.0.0.1', port: 5378, hmr: false }, logLevel: 'error' })
const report = []
const quality = before ? ['Sparsam', 'Hoch'] : ['Sparsam', 'Hoch', 'Ultra']
let renderer
let browser
try {
  await server?.listen()
  browser = await chromium.launch({
    channel: 'chromium',
    args: [
      '--enable-gpu',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  })
  for (const map of maps) {
    const page = await browser.newPage({
      viewport: full ? { width: 1280, height: 720 } : { width: 640, height: 360 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /shader error|INVALID_OPERATION|feedback loop/i.test(m.text()))
        errors.push(m.text())
    })
    const session = await page.context().newCDPSession(page)
    await page.goto(new URL('tools/scene.html?' + map, before || server.resolvedUrls.local[0]).href)
    await page.waitForFunction(() => window.preview && window.v.stats().frame > 1, null, { timeout: 60000 })
    // The preview boots once in Hoch before switching in-place across the available settings.
    const sceneReadyMs = await page.evaluate(() => Math.round(performance.now()))
    renderer ??= await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const extension = gl.getExtension('WEBGL_debug_renderer_info')
      return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
    const pilot = map === 'office-01'
    const base = pilot
      ? [4.94, 34.34, 2.71, -0.37, 58]
      : await page.evaluate(() => {
          const { x, z, yaw, pitch } = window.v.world.level.start
          return [x, z, yaw, pitch, 70]
        })
    async function show(q, power = 1, beam = false) {
      return page.evaluate(
        async ({ base, q, power, beam }) => {
          window.preview([...base, q, power])
          window.v.world.beam = beam
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
          return window.v.stats()
        },
        { base, q, power, beam }
      )
    }
    const grab = async (name) => PNG.sync.read(await page.screenshot({ path: dir + '/' + name + '.png' }))
    for (const q of quality) {
      const stats = await show(q)
      if (!before) assert(stats.probes, 'Fehlende Lichtdaten für ' + map)
      assert.equal(stats.quality, q === 'Ultra' && !stats.hdr ? 'Hoch' : q)
      if (!before && q !== 'Sparsam' && pilot) assert(stats.shadows > 0)
      const sample = await page.evaluate(
        async ({ base, pilot, q, count }) => {
          const times = []
          let previous
          for (let i = 0; i < count + 9; i++) {
            const now = await new Promise(requestAnimationFrame)
            if (i >= 9) times.push(now - previous)
            previous = now
            const t = Math.min(1, Math.max(0, (i - 8) / count))
            const [x, z, yaw, pitch, fov] = base
            const pose = pilot
              ? [
                  x + 0.78 * (1 - t),
                  z - 1.14 * (1 - t),
                  yaw - 0.19 * (1 - t),
                  pitch + 0.2 * (1 - t),
                  fov + 12 * (1 - t),
                ]
              : [x, z, yaw + 0.7 * t, pitch, fov]
            window.preview([...pose, q, 1])
          }
          times.sort((a, b) => a - b)
          return {
            frames: times.length,
            medianMs: +times[Math.floor(count * 0.5)].toFixed(2),
            p95Ms: +times[Math.ceil(count * 0.95) - 1].toFixed(2),
          }
        },
        { base, pilot, q, count: full ? 60 : 4 }
      )
      const heap = await session.send('Runtime.getHeapUsage')
      report.push({ map, q, sceneReadyMs, jsHeapBytes: heap.usedSize, ...stats, ...sample })
      if (pilot) {
        const on = await grab(q + '-an')
        if (before) continue
        await show(q, 0)
        const off = await grab(q + '-aus')
        // Measure the desk and surrounding architecture separately, excluding the tube itself.
        for (const [a, b] of [
          [0.06, 0.25],
          [0.38, 0.58],
          [0.72, 0.94],
        ]) {
          let delta = 0,
            n = 0
          for (let y = Math.floor(a * on.height); y < b * on.height; y++)
            for (let x = Math.floor(0.15 * on.width); x < 0.75 * on.width; x++) {
              const i = 4 * (on.width * y + x)
              delta += on.data[i] - off.data[i]
              n++
            }
          assert(delta / n > 1, q + ' · Panel ohne Wirkung im Bereich ' + a + ' · ' + delta / n)
        }
        if (q !== 'Sparsam') {
          await show(q, 1, true)
          const light = await grab(q + '-spot')
          let diff = 0
          for (let i = 0; i < on.data.length; i += 4) diff += Math.abs(on.data[i] - light.data[i])
          assert(diff > on.width * on.height, 'Prüflicht ohne Wirkung')
          await show(q)
        }
      }
    }
    await show('Sparsam')
    assert.deepEqual(errors, [])
    console.log(
      map,
      report
        .slice(-quality.length)
        .map((r) => r.q + ' ' + r.medianMs + '/' + r.p95Ms + ' ms')
        .join(' · ')
    )
    await page.close()
  }
  writeFileSync(
    dir + '/report.json',
    JSON.stringify({ browser: browser.version(), renderer, full, before: !!before, report }, null, 2) + '\n'
  )
} finally {
  await browser?.close()
  await server?.close()
}
