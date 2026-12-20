// Exercise both production builds. No simulation hooks or writable debug state.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { preview } from 'vite'

const shots = process.env.ARCADE_SHOTS
if (shots) await mkdir(shots, { recursive: true })

// Find the white marble and the sole pink crystal in the actual game pixels.
// Exclude the header/footer. The same check works with no HUD or DOM score.
function locate(buffer) {
  const { data, width, height } = PNG.sync.read(buffer)
  const marble = { x: 0, y: 0, pixels: 0 }, crystal = { ...marble }
  for (let y = Math.floor(height * 0.18); y < height * 0.82; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      const r = data[i], g = data[i+1], b = data[i+2]
      const target = Math.min(r, g, b) > 218 ? marble
        : r > 125 && r > 1.8 * g && b > g * 1.2 && r > b * 1.1 ? crystal : null
      if (target) { target.pixels++; target.x += x; target.y += y }
    }
  }
  for (const t of [marble, crystal]) {
    t.x = Math.round(t.x / Math.max(1, t.pixels))
    t.y = Math.round(t.y / Math.max(1, t.pixels))
  }
  return { marble, crystal }
}

async function play(browser, hud) {
  const dir = hud ? 'dist-arcade' : 'dist-arcade-bare'
  const server = await preview({
    configFile: false, build: { outDir: resolve(dir) }, preview: { host: '127.0.0.1', port: 0 },
  })
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1080, height: 720 }, hasTouch: true })
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => {
    if (/\/levels\/|\.glb|restlicht/i.test(req.url()) || (!hud && /xtend|rmt-kernel/i.test(req.url())))
      errors.push(req.url())
  })
  page.setDefaultTimeout(10000)
  const measure = async (label, valid) => {
    const end = Date.now() + 7000
    let sample
    do {
      const frame = await page.screenshot()
      sample = locate(frame)
      if (sample.marble.pixels > 30 && valid(sample)) {
        if (shots) await writeFile(resolve(shots, dir + '-' + label + '.png'), frame)
        return sample
      }
      await page.waitForTimeout(70)
    } while (Date.now() < end && !errors.length)
    assert.fail(JSON.stringify({ dir, label, sample, errors }))
  }
  const score = async digits => {
    if (hud) await page.locator('output').filter({ hasText: digits }).waitFor()
    else assert.equal(await page.locator('#hud > *').count(), 0)
  }
  const control = (name, code) => hud ? page.locator('[data-act="' + name + '"]').click() : page.keyboard.press(code)
  try {
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window)
      window.frameCount = 0
      window.requestAnimationFrame = fn => request(t => { window.frameCount++; fn(t) })
    })
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/')
    await score('000')
    const canvas = await page.locator('canvas').elementHandle()
    const initial = s => Math.abs(s.marble.x - 540) < 10 && s.crystal.pixels > 100 && s.crystal.x > 660
    const start = await measure('start', initial)
    await control('pause', 'Escape')
    if (hud) await page.locator('[data-act="resume"]').waitFor()
    await page.keyboard.down('d')
    await page.waitForTimeout(700)
    assert.deepEqual((await measure('pause', initial)).marble, start.marble)
    await control('resume', 'Escape')
    await page.waitForTimeout(250)
    await page.keyboard.up('d')
    await measure('resume', initial) // Held input from the pause was dropped.
    await page.keyboard.down('ArrowRight')
    const point = await measure('point', s => s.marble.x > 680 && !s.crystal.pixels)
    await page.keyboard.up('ArrowRight')
    await score('001')
    await control('restart', 'r')
    await score('000')
    await measure('restart', initial)
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = await measure('mobile', s => s.crystal.pixels > 40 && s.crystal.y < s.marble.y - 60)
    await page.touchscreen.tap(mobile.crystal.x, mobile.crystal.y)
    const touch = await measure('touch', s => s.marble.y < 350 && !s.crystal.pixels)
    await score('001')
    assert.ok(await canvas.evaluate(c => c === document.querySelector('canvas')))
    await page.keyboard.press('Escape')
    await page.keyboard.press('r')
    await score('000')
    await measure('reset', s => s.crystal.pixels > 40 && s.crystal.y < s.marble.y - 60)
    await page.evaluate(() => {
      for (let i = 0; i < 2; i++) window.dispatchEvent(new PageTransitionEvent('pagehide'))
    })
    await page.waitForTimeout(250)
    const stopped = await page.evaluate(() => window.frameCount)
    assert.ok(stopped > 0)
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(() => window.frameCount), stopped, 'Frame loop after disposal')
    assert.deepEqual(errors, [])
    console.log(JSON.stringify({ dir, browser: browser.version(), start, point, mobile, touch, framesAfterDispose: 0 }))
  } finally {
    await page.close()
    await server.close()
  }
}

const browser = await chromium.launch({
  channel: 'chromium', args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
try {
  await play(browser, true)
  await play(browser, false)
} finally {
  await browser.close()
}
