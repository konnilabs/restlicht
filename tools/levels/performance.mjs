import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const previous = process.argv.includes('--previous')
const url = process.env.GAME_URL || 'http://127.0.0.1:8082/'
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const results = []
try {
  for (const quality of ['Hoch', 'Sparsam'])
    for (const [i, theme] of ['office', 'airport', 'tunnels'].entries()) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
      page.on('pageerror', console.error)
      await page.addInitScript((quality) => {
        localStorage.setItem('restlicht:settings:v1', JSON.stringify({ quality, sound: false }))
        window.framesSeen = []
        window.restlichtFrame = ({ now, stats }) => {
          if (!window.framesSeen.length) window.loadMs = Math.round(performance.now() - window.mark)
          window.framesSeen.push([now, stats.calls])
          return { forward: 0, right: 0, turn: 0.5, lookX: 0, lookY: 0 }
        }
        document.addEventListener('click', () => (window.mark = performance.now()), true)
      }, quality)
      await page.goto(url)
      const click = (a) =>
        page
          .locator('[data-act="' + a + '"]')
          .first()
          .click()
      if (!previous) await click('theme' + i)
      await click(previous ? 'level' + i : theme + '-01')
      await page.waitForFunction(() => window.framesSeen.length >= 145, null, { timeout: 60000 })
      const stats = await page.evaluate(() => {
        const f = window.framesSeen.slice(24, 145)
        const times = f
          .slice(1)
          .map(([v], i) => v - f[i][0])
          .sort((a, b) => a - b)
        const calls = f.map((a) => a[1]).sort((a, b) => a - b)
        return {
          loadMs: window.loadMs,
          medianMs: +times[60].toFixed(2),
          p95Ms: +times[113].toFixed(2),
          medianCalls: calls[60],
          maxCalls: calls.at(-1),
        }
      })
      console.log(theme, quality, stats)
      results.push({ theme, quality, ...stats })
      await page.close()
    }
  writeFileSync(
    'docs/kampagne/' + (previous ? 'vorher' : 'nachher') + '.json',
    JSON.stringify({ browser: browser.version(), results }, null, 2)
  )
} finally {
  await browser.close()
}
