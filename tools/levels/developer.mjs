import { observeStorage } from '../engine/storage-observer.mjs'
// Dev-only acceptance checks. Use GAME_URL=http://127.0.0.1:8082/ for a release build.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium, webkit } from 'playwright'
import { PNG } from 'pngjs'
import { createServer } from 'vite'

const safari = process.argv.includes('--webkit')
const output = safari ? '.tmp/developer/webkit' : '.tmp/developer'
const server = process.env.GAME_URL ? null : await createServer({
  server: { host: '127.0.0.1', port: 5394, hmr: false }, logLevel: 'error',
})
const browser = safari ? await webkit.launch() : await chromium.launch({
  channel: 'chromium', args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const errors = []
const report = { engine: safari ? 'WebKit' : 'Chromium', browser: browser.version(), layouts: [], tours: [] }
const action = a => '[data-act="' + a + '"]'
const click = (p, a) => p.locator(action(a)).first().click()
const check = (p, a, value) => p.waitForSelector(action(a) + '[aria-checked="' + value + '"]')
const press = (p, key) => p.keyboard.press(key)
const screen = (p, mode) => p.waitForSelector('#ui[data-screen="' + mode + '"]')
const capture = (p, name) => p.screenshot({ path: output + '/' + name + '.jpg', quality: 94 })
const stats = (p, enabled) => p.waitForSelector('#dev-stats', { state: enabled ? 'visible' : 'hidden' })
const frame = p => p.evaluate(() => window.latest)
const bestKeys = p => p.evaluate(async () => Object.keys(await window.readStorage()).filter(k => k.startsWith('restlicht:best:')))
const prefs = p => p.evaluate(async () => (await window.readStorage())['restlicht:settings:v1'])
const waitPlay = (p, id, after = -1) => p.waitForFunction(([expected, n]) =>
  window.latest?.id === expected && !window.latest.tour && window.latest.stats.frame > n &&
  !!document.querySelector('[data-screen=play] .run #timer'), [id, after])
const ms = async p => {
  const text = await p.textContent('#timer')
  assert.match(text, /^\d+:\d\d,\d\d$/)
  const [m, s, c] = text.split(/[:,]/).map(Number)
  return m * 60000 + s * 1000 + c * 10
}

async function makePage(mobile = false) {
  const p = await browser.newPage({
    serviceWorkers: 'block',
    ...(mobile ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
      : { viewport: { width: 1366, height: 768 } }),
  })
  p.setDefaultTimeout(15000)
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await p.addInitScript(observeStorage)
  await p.addInitScript(() => {
    // Only the approach to the exit uses the existing real-input test driver.
    window.restlichtFrame = sample => {
      window.latest = sample
      if (!sample.tour) return window.navigate?.(sample.pose)
    }
    // Count non-looping one-shots separately from the continuous office ambience.
    window.oneShots = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer) window.oneShots.push(this.buffer.duration)
      return start.apply(this, args)
    }
  })
  await p.goto(process.env.GAME_URL || server.resolvedUrls.local[0])
  await p.waitForSelector(action('theme0'))
  return p
}

async function layout(p, name) {
  const result = await p.evaluate(() => {
    const elements = [...document.querySelectorAll('.hudclock, .hud button, .hints, #dev-stats, .tour-notice')]
      .filter(el => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden')
    const boxes = elements.map(el => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return { id: el.dataset.act || el.id || el.className, x, y, width, height }
    })
    const problems = []
    // On touch WebKit a :hover rule can survive the tap. The active button
    // must keep its light background even while that pseudo-class matches.
    const color = document.createElement('canvas').getContext('2d')
    for (const button of document.querySelectorAll('.devkeys [aria-pressed=true]')) {
      const style = getComputedStyle(button)
      color.fillStyle = style.getPropertyValue('--amber').trim()
      const expected = color.fillStyle
      color.fillStyle = style.backgroundColor
      if (color.fillStyle !== expected) problems.push(button.dataset.act + ' ohne aktiven Hintergrund')
    }
    for (const [i, a] of boxes.entries()) {
      if (a.x < -1 || a.y < -1 || a.x + a.width > innerWidth + 1 || a.y + a.height > innerHeight + 1)
        problems.push(a.id + ' außerhalb der Ansicht')
      for (const b of boxes.slice(0, i)) {
        if (a.x + a.width > b.x + 1 && b.x + b.width > a.x + 1 && a.y + a.height > b.y + 1 && b.y + b.height > a.y + 1)
          problems.push(a.id + ' überdeckt ' + b.id)
      }
    }
    return { width: innerWidth, height: innerHeight, boxes, problems }
  })
  report.layouts.push({ name, ...result })
  await capture(p, name)
  assert.deepEqual(result.problems, [], name + ': ' + result.problems.join(', '))
}

async function settings(p, name) {
  await check(p, 'developer', true)
  const body = await p.locator('.sheet.settings').innerText()
  assert.match(body, /\bK\b/i)
  assert.match(body, /\bI\b/i)
  assert.ok(await p.locator('.sheet.settings').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await capture(p, name)
}

async function help(p, enabled) {
  await click(p, 'help')
  await screen(p, 'help')
  await gates(p, 'help')
  const rows = await p.locator('.sheet .option').allInnerTexts()
  assert.equal(rows.some(text => /Kamerafahrt\s*K/.test(text)), enabled)
  assert.equal(rows.some(text => /Statistik\s*I/.test(text)), enabled)
  await click(p, 'close')
}

async function telemetry(p) {
  await stats(p, true)
  await p.waitForFunction(() => {
    const text = document.querySelector('#dev-stats')?.innerText || ''
    const { width, height } = window.latest.stats
    return /[1-9]\d*\s*FPS/i.test(text) && /\d+,\d+\s*ms/i.test(text) && text.includes(width + ' × ' + height)
  })
  const value = await p.locator('#dev-stats').innerText()
  for (const pattern of [/FPS/i, /ms/i, /Draw\s*Calls/i, /Dreiecke/i, /Geometrien/i, /Texturen/i, /\d+\s*[x×]\s*\d+/i])
    assert.match(value, pattern)
  const sample = await frame(p)
  const [fps, interval, calls, triangles, geometries, textures] = await p.locator('#dev-stats b').evaluateAll(nodes =>
    nodes.map(el => Number(el.textContent.replaceAll('.', '').replace(',', '.'))))
  assert.ok(fps > 0 && interval > 0 && Math.abs(fps * interval - 1000) <= interval + fps * .1)
  assert.ok(calls > 0 && triangles > 0 && geometries > 0 && textures > 0)
  assert.ok(sample.stats.calls > 0 && sample.stats.triangles > 0)
  return value
}

async function walk(p) {
  const { pose } = await frame(p)
  const before = await p.evaluate(() => window.oneShots.length)
  await p.keyboard.down('w')
  try {
    await p.waitForFunction(({ x, z }) => Math.hypot(window.latest.pose.x - x, window.latest.pose.z - z) > 2.1, pose)
  } finally { await p.keyboard.up('w') }
  await p.waitForTimeout(350)
  return p.evaluate(n => window.oneShots.slice(n), before)
}

async function gates(p, expected) {
  await press(p, 'k')
  await press(p, 'i')
  await p.waitForTimeout(180)
  assert.equal(await p.getAttribute('#ui', 'data-screen'), expected)
  assert.equal(await p.locator('#dev-stats, .tour').count(), 0)
}

function movement(a, b) {
  const { width, height, data } = PNG.sync.read(a)
  const second = PNG.sync.read(b).data
  let changed = 0, total = 0
  // Exclude the HUD, time and statistics. Test motion in the actual 3D image.
  for (let y = Math.floor(height * .32); y < height * .74; y += 3)
    for (let x = Math.floor(width * .32); x < width * .74; x += 3) {
      const i = (y * width + x) * 4
      total++
      if (Math.abs(data[i] - second[i]) + Math.abs(data[i + 1] - second[i + 1]) +
          Math.abs(data[i + 2] - second[i + 2]) > 15) changed++
    }
  return changed / total
}

async function tour(p, id) {
  await screen(p, 'tour')
  await p.waitForFunction(() => window.latest?.tour && !!document.querySelector('.hud.tour'))
  assert.equal(await p.locator('#timer, .resulttime').count(), 0)
  const first = await frame(p)
  assert.match(await p.locator('.tour-notice').innerText(), /Kamerafahrt\s*K\s*Beenden/i)
  const a = await p.screenshot()
  await p.waitForFunction(({ now, pose }) =>
    window.latest.tour && window.latest.now > now + 1250 &&
      Math.hypot(window.latest.pose.x - pose.x, window.latest.pose.z - pose.z) > .04, first)
  const last = await frame(p)
  const b = await p.screenshot()
  const distance = Math.hypot(last.pose.x - first.pose.x, last.pose.z - first.pose.z)
  const change = movement(a, b)
  assert.ok(distance > .04, 'Tourkamera steht still')
  assert.ok(change > .015, 'Gerendertes Bild bewegt sich nicht')
  assert.equal(last.id, id)
  assert.deepEqual(await bestKeys(p), [])
  report.tours.push({ id, duration: last.now - first.now, distance, change })
}

async function desktop() {
  const p = await makePage()
  const id = 'office-01'
  await help(p, false)
  await click(p, 'settings')
  await check(p, 'footsteps', true)
  await check(p, 'developer', false)
  await click(p, 'qualitySparsam')
  await p.waitForSelector(action('qualitySparsam') + '.active')
  await click(p, 'close')
  await click(p, 'theme0')
  await click(p, id)
  await waitPlay(p, id)
  const start = await frame(p)
  await gates(p, 'play')
  assert.deepEqual((await frame(p)).pose, start.pose)
  assert.equal(await ms(p), 0)
  report.enabledSounds = await walk(p)
  await press(p, 'Escape')
  await click(p, 'settings')
  await click(p, 'footsteps')
  await check(p, 'footsteps', false)
  await click(p, 'developer')
  await settings(p, 'desktop-settings')
  await check(p, 'sound', true)
  const stored = await prefs(p)
  assert.equal(stored.footsteps, false)
  assert.equal(stored.developer, true)
  await p.reload({ waitUntil: 'domcontentloaded' })
  await click(p, 'settings')
  await check(p, 'footsteps', false)
  await check(p, 'developer', true)
  await gates(p, 'settings')
  await click(p, 'close')
  await gates(p, 'menu')
  await help(p, true)
  await click(p, 'theme0')
  await click(p, id)
  await waitPlay(p, id)
  await press(p, 'i')
  report.stats = await telemetry(p)
  await layout(p, 'desktop-stats')
  assert.equal(await ms(p), 0)
  const history = await p.locator('#dev-stats canvas').evaluate(el => el.toDataURL())
  report.disabledSounds = await walk(p)
  report.walkingStats = await telemetry(p)
  await p.waitForFunction(prev => document.querySelector('#dev-stats canvas')?.toDataURL() !== prev, history)
  await layout(p, 'desktop-walking')
  await press(p, 'i')
  await stats(p, false)
  assert.ok(report.enabledSounds.length > 0, 'Keine Schrittgeräusche beim Gehen')
  assert.deepEqual(report.disabledSounds, [])
  await press(p, 'm')
  await screen(p, 'map')
  await gates(p, 'map')
  const lastWalking = await frame(p)
  await press(p, '5')
  await waitPlay(p, id, lastWalking.stats.frame)
  const player = await frame(p)
  const prior = await ms(p)
  await press(p, 'k')
  await tour(p, id)
  await press(p, 'i')
  report.cameraStats = await telemetry(p)
  assert.equal(await p.locator('.tour-notice').isVisible(), false)
  await layout(p, 'desktop-camera')
  await press(p, 'i')
  await stats(p, false)
  assert.equal(await p.locator('.tour-notice').isVisible(), false)
  await press(p, 'i')
  await stats(p, true)
  assert.equal(await p.locator('.tour-notice').isVisible(), false)
  await p.keyboard.down('w')
  await press(p, 'm')
  await p.keyboard.up('w')
  await screen(p, 'tour')
  await press(p, 'k')
  await waitPlay(p, id, player.stats.frame)
  const elapsed = await ms(p)
  report.clock = { prior, elapsed }
  assert.ok(elapsed >= prior && elapsed - prior < 500, 'Spieluhr während Kamerafahrt weitergelaufen')
  assert.deepEqual((await frame(p)).pose, player.pose)
  await stats(p, true)
  await p.waitForFunction(s => document.querySelector('#timer').textContent !== s, await p.textContent('#timer'))
  await press(p, 'k')
  await screen(p, 'tour')
  await press(p, 'Escape')
  await screen(p, 'pause')
  await gates(p, 'pause')
  await click(p, 'resume')
  await waitPlay(p, id)
  await stats(p, true)
  assert.deepEqual((await frame(p)).pose, player.pose)
  await press(p, 'k')
  await screen(p, 'tour')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await screen(p, 'pause')
  const last = await frame(p)
  await click(p, 'retry')
  await waitPlay(p, id, last.stats.frame)
  await stats(p, false)
  assert.equal(await ms(p), 0)
  assert.deepEqual((await frame(p)).pose, start.pose)
  await press(p, 'k')
  await screen(p, 'tour')
  await p.waitForTimeout(400)
  await press(p, 'k')
  await waitPlay(p, id)
  assert.equal(await ms(p), 0)
  await press(p, 'i')
  await stats(p, true)
  await click(p, 'pause')
  await click(p, 'menu')
  await screen(p, 'menu')
  await stats(p, false)
  await click(p, 'places')
  await click(p, 'classics')
  await click(p, 'level2')
  await waitPlay(p, 'tunnels')
  await stats(p, false)
  await press(p, 'k')
  await tour(p, 'tunnels')
  await capture(p, 'classic-tunnels')
  await press(p, 'Escape')
  await click(p, 'settings')
  await click(p, 'defaults')
  await check(p, 'developer', false)
  await check(p, 'footsteps', true)
  await click(p, 'close')
  await click(p, 'resume')
  await waitPlay(p, 'tunnels')
  await gates(p, 'play')
  assert.deepEqual(await bestKeys(p), [])
  await p.close()
}

async function mobile() {
  const p = await makePage(true)
  const tap = a => p.locator(action(a)).first().tap()
  await tap('settings')
  await tap('developer')
  await settings(p, 'mobile-settings')
  await tap('close')
  await tap('theme1')
  await tap('airport-01')
  await waitPlay(p, 'airport-01')
  await tap('stats')
  await telemetry(p)
  await layout(p, 'mobile-stats')
  await tap('tour')
  await tour(p, 'airport-01')
  await layout(p, 'mobile-camera')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => window.latest.stats.width > window.latest.stats.height)
  await telemetry(p)
  await layout(p, 'landscape-camera')
  await tap('tour')
  await waitPlay(p, 'airport-01')
  await telemetry(p)
  await layout(p, 'landscape-stats')
  assert.equal(await ms(p), 0)
  await tap('pause')
  await tap('settings')
  await tap('developer')
  await check(p, 'developer', false)
  await tap('close')
  await tap('resume')
  await waitPlay(p, 'airport-01')
  await stats(p, false)
  assert.equal(await p.locator(action('tour') + ',' + action('stats')).count(), 0)
  await p.close()
}

// Stop just before the finish plane. Keep the genuine pose, trigger, clock and
// score path intact, then complete the run only after returning to the player.
async function goal() {
  const script = await build({
    stdin: {
      contents: `
        import { driver } from './src/route'
        import { levels } from './src/levels'
        import { IDLE } from './src/sim'
        const level = levels[0]
        const command = driver(level)
        window.navigate = pose => {
          const axes = command(pose)
          const remaining = pose.z - level.exit.z
          if (window.finish || Math.abs(pose.x - level.exit.x) > .6 || remaining > .8) return axes
          if (remaining > .33) return { ...axes, forward: axes.forward * .42, right: axes.right * .42 }
          window.atDoor = level.exit
          return IDLE
        }
      `,
      resolveDir: process.cwd(),
    },
    bundle: true, format: 'iife', write: false,
  })
  const p = await makePage()
  await click(p, 'settings')
  await click(p, 'qualitySparsam')
  await click(p, 'developer')
  await check(p, 'developer', true)
  await click(p, 'close')
  await click(p, 'classics')
  await click(p, 'level0')
  await waitPlay(p, 'office')
  await p.addScriptTag({ content: script.outputFiles[0].text })
  await p.waitForFunction(() => window.atDoor, null, { timeout: 60000 })
  await p.waitForTimeout(1100)
  const player = await frame(p)
  const exit = await p.evaluate(() => window.atDoor)
  const remaining = player.pose.z - exit.z
  assert.ok(remaining > 0 && remaining < .33 && Math.abs(player.pose.x - exit.x) < .6)
  await capture(p, 'office-threshold')
  const prior = await ms(p)
  await press(p, 'k')
  await tour(p, 'office')
  await capture(p, 'office-threshold-camera')
  await press(p, 'k')
  await waitPlay(p, 'office')
  const resumed = await ms(p)
  assert.ok(resumed >= prior && resumed - prior < 500)
  assert.deepEqual((await frame(p)).pose, player.pose)
  await p.evaluate(() => { window.finish = true })
  await p.waitForSelector('.resulttime')
  await gates(p, 'result')
  const records = await bestKeys(p)
  assert.equal(records.length, 1)
  assert.match(records[0], /^restlicht:best:office:/)
  report.finish = { remaining, prior, resumed, score: await p.textContent('.resulttime') }
  await p.close()
}

try {
  await mkdir(output, { recursive: true })
  await server?.listen()
  if (process.env.GAME_URL) {
    const sw = await fetch(new URL('/sw.js', process.env.GAME_URL))
    report.revision = (await sw.text()).match(/const revision = ['"]([^'"]+)/)?.[1]
  }
  await desktop()
  await mobile()
  await goal()
  assert.deepEqual(errors, [])
  await writeFile(output + '/report.json', JSON.stringify(report, null, 2))
  console.log(report.engine, report.browser, report.tours, report.clock)
} catch (error) {
  console.error(error, errors)
  for (const context of browser.contexts()) for (const p of context.pages()) {
    console.error(await p.locator('#ui').innerText({ timeout: 1000 }).catch(() => ''))
    await capture(p, 'failure').catch(() => {})
  }
  process.exitCode = 1
} finally {
  await browser.close()
  await server?.close()
}
