import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5374, hmr: false }, logLevel: 'error' })
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const dir = '.tmp/levels/frames'
mkdirSync(dir, { recursive: true })
const errors = [],
  runs = []
try {
  await server.listen()
  for (const id of ['office-01', 'airport-01', 'tunnels-01']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto(server.resolvedUrls.local[0] + 'tools/scene.html?' + id)
    await page.waitForFunction(() => window.v?.stats().frame >= 3)
    const { report } = JSON.parse(readFileSync('docs/kampagne/' + id + '.json', 'utf8'))
    for (const quality of ['Hoch', 'Sparsam']) {
      // Simulate every 25ms input. Draw a visual sample at least every 2.5s
      // and capture twelve checkpoints per run for contact sheets.
      const summary = await page.evaluate(
        async ({ report, quality }) => {
          const { drive } = await import('/tools/levels/drive.ts')
          const view = window.v,
            level = view.world.level
          view.configure({ quality, calm: true, sound: false, fov: 70, bob: 0, sensitivity: 1 })
          let last = 0
          const samples = [],
            calls = []
          const outcome = drive(level, report, (pose, ms) => {
            if (ms - last < 2500 && ms !== 0) return
            view.render(pose, ms)
            calls.push(view.stats().calls)
            samples.push({ ...pose })
            last = ms
          })
          window.checkpoints = Array.from(
            { length: 12 },
            (_, i) => samples[Math.round(((samples.length - 1) * i) / 11)]
          )
          return {
            ...outcome,
            rendered: samples.length,
            checkpoints: window.checkpoints,
            maxCalls: Math.max(...calls),
          }
        },
        { report, quality }
      )
      runs.push({ id, quality, ...summary })
      console.log(id, quality, summary.durationMs, summary.rendered)
      for (let i = 0; i < summary.checkpoints.length; i++) {
        const point = summary.checkpoints[i]
        await page.evaluate(
          async ({ point, quality }) => {
            window.preview([point.x, point.z, point.yaw, point.pitch, 70, quality, 0, point.crouch])
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
          },
          { point, quality }
        )
        const name = id + '-' + quality + '-' + String(i).padStart(2, '0') + '.jpg'
        await page.screenshot({ path: dir + '/' + name, quality: 92 })
      }
    }
    await page.close()
  }
  if (errors.length) throw Error(errors.join('\n'))
  writeFileSync('docs/kampagne/bildpruefung.json', JSON.stringify(runs, null, 2))
} finally {
  await browser.close()
  await server.close()
}
