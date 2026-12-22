import { observeStorage } from '../engine/storage-observer.mjs'
import { writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { readJSON, reference, mode, dest, dist, click, sel, url, run, page } from './env.mjs'

const dir = dest + '/actions'
await mkdir(dest, { recursive: true })
await mkdir(dir)
const exact = {},
  notes = {}
const timer = async (p) => {
  const time = await p.textContent('#timer')
  assert.match(time, /^\d+:\d\d,\d\d$/)
  return Number(time.slice(0, -6)) * 60000 + Number(time.slice(-5, -3)) * 1000 + Number(time.slice(-2)) * 10
}
const shot = (p, id) => p.screenshot({ path: dir + '/' + id + '.png' })
const current = (p) => p.evaluate(() => window.last.pose)
async function ready(p, id) {
  await p.waitForSelector('.run')
  await p.waitForFunction((id) => window.last?.id === id, id)
}
async function rest(p, ms = 200) {
  const before = await p.evaluate(() => window.last.now)
  await p.waitForFunction((t) => last.now >= t, before + ms)
}
async function healthy(p) {
  assert.deepEqual(p.errors, [])
  await p.close()
}
// Exercise the selected build's Office map. The original migration fixture
// predates the new collision body in the Office campaign.
const oldKey = 'restlicht:best:campaign:office-01:6a6bdda249472b32'
const office = (await readJSON(dist + '/levels/index.json')).levels.find((l) => l.id === 'office-01')
const mapKey = 'restlicht:best:campaign:office-01:' + office.revision
const save = { 'restlicht:best:office:2117:2': '66120', [mapKey]: '78650' }
async function controls(browser) {
  const p = await page(browser, {}, { save, prefs: { fov: 81, bob: 31, sound: true } })
  await p.addInitScript(observeStorage)
  const audio = new Set()
  p.on('response', (r) => {
    if (r.url().includes('/audio/') && r.ok()) audio.add(new URL(r.url()).pathname)
  })
  const ids = (s) => p.locator(s).evaluateAll((els) => els.map((el) => el.dataset.act))
  const clockEmpty = async () => assert.equal(await timer(p), 0)
  await p.goto(url.base)
  await p.waitForSelector(sel('theme0'))
  exact.themes = await ids('.cards button')
  assert.deepEqual(exact.themes, ['theme0', 'theme1', 'theme2'])
  await click(p, 'theme0')
  await p.waitForSelector(sel('office-01'))
  assert.match(await p.textContent(sel('office-01')), /01:18,65/)
  await click(p, 'places')
  await click(p, 'settings')
  assert.equal(await p.inputValue('[data-option=fov]'), '81')
  assert.equal(await p.inputValue('[data-option=bob]'), '31')
  await p.locator('[data-option=fov]').fill('90')
  await p.locator('[data-option=bob]').fill('44')
  await p.locator('[data-option=sensitivity]').fill('1.5')
  await click(p, 'qualitySparsam')
  await click(p, 'footsteps')
  await p.waitForSelector(sel('footsteps') + '[aria-checked=false]')
  await click(p, 'developer')
  await p.waitForSelector(sel('developer') + '[aria-checked=true]')
  await p.reload()
  await click(p, 'settings')
  assert.equal(await p.inputValue('[data-option=fov]'), '90')
  assert.equal(await p.inputValue('[data-option=bob]'), '44')
  assert.equal(await p.inputValue('[data-option=sensitivity]'), '1.5')
  await p.waitForSelector(sel('qualitySparsam') + '.active')
  await p.waitForSelector(sel('developer') + '[aria-checked=true]')
  await p.waitForSelector(sel('footsteps') + '[aria-checked=false]')
  await click(p, 'footsteps')
  await p.waitForSelector(sel('footsteps') + '[aria-checked=true]')
  await p.keyboard.press('Escape')
  await click(p, 'classics')
  await p.waitForSelector(sel('level0'))
  exact.classics = await ids('.cards button')
  assert.match(await p.textContent(sel('level0')), /01:06,12/)
  await click(p, 'campaign')
  await click(p, 'theme0')
  await p.waitForSelector(sel('office-01'))
  assert.match(await p.textContent(sel('office-01')), /01:18,65/)
  exact.office = await ids('.routes button')
  await click(p, 'office-01')
  await ready(p, 'office-01')
  const start = (exact.start = await current(p))
  await p.evaluate(() => {
    window.original = document.querySelector('#world')
  })
  await clockEmpty()
  await p.keyboard.down('m')
  await p.keyboard.down('m') // repeat
  await p.keyboard.up('m')
  await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
  const timeStart = await timer(p)
  await p.keyboard.down('w')
  await p.keyboard.down('ArrowLeft')
  await p.waitForTimeout(360)
  assert((await timer(p)) - timeStart >= 200)
  await p.keyboard.up('w')
  await p.keyboard.up('ArrowLeft')
  exact.map = await p.evaluate(async () => {
    const canvas = document.querySelector('#floorplan')
    const bytes = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
    return { width: canvas.width, height: canvas.height, sha }
  })
  await click(p, 'zoom')
  await p.waitForSelector('.mapview.detail')
  await p.keyboard.press('5')
  await ready(p, 'office-01')
  await rest(p)
  assert.deepEqual(await current(p), start)
  await click(p, 'map')
  await p.waitForSelector('.map')
  await click(p, 'map')
  await ready(p, 'office-01')
  await p.mouse.move(380, 310)
  await p.mouse.down()
  // Keep the four events on separate frames. Native event coalescing changes
  // the order of floating-point additions. drag.mjs tests both cases exactly.
  for (let i = 1; i <= 4; i++) {
    await p.mouse.move(380 + 10 * i, 310 + 3 * i)
    await rest(p, 70)
  }
  await p.mouse.up()
  await rest(p)
  const turned = (exact.drag = await current(p))
  assert(Math.abs(turned.yaw - start.yaw + 40 * 0.0038 * 1.5) < 1e-8)
  assert(Math.abs(turned.pitch - start.pitch + 12 * 0.0038 * 1.5) < 1e-8)
  await p.mouse.click(420, 322)
  await p.waitForFunction(() => document.pointerLockElement === window.original)
  await p.keyboard.press('m')
  await p.waitForSelector('.map')
  await p.waitForFunction(() => document.pointerLockElement === null)
  await p.waitForTimeout(240)
  assert(await p.locator('.map').isVisible())
  await p.keyboard.press('5')
  await ready(p, 'office-01')
  await rest(p)
  assert.deepEqual(await current(p), turned)
  await p.keyboard.press('i')
  await p.waitForSelector('#dev-stats')
  await p.keyboard.press('k')
  await p.waitForSelector('.tour')
  await p.waitForFunction(() => last.tour)
  await p.keyboard.press('k')
  await p.waitForFunction(() => !last.tour)
  await ready(p, 'office-01')
  assert.deepEqual(await current(p), turned)
  await p.keyboard.press('i')
  await p.waitForSelector('#dev-stats', { state: 'detached' })
  await p.keyboard.press('Escape')
  await p.waitForSelector(sel('resume'))
  await p.keyboard.down('s')
  await p.keyboard.press('m')
  await p.waitForTimeout(700)
  await click(p, 'resume')
  await ready(p, 'office-01')
  await rest(p, 300)
  assert.deepEqual(await current(p), turned)
  await p.keyboard.up('s')
  await click(p, 'pause')
  await click(p, 'retry')
  await ready(p, 'office-01')
  await rest(p)
  assert.deepEqual(await current(p), start)
  await clockEmpty()
  await p.keyboard.down('ArrowUp')
  await p.waitForFunction((z) => window.last.pose.z < z - 0.1, start.z)
  await p.waitForFunction(() => document.querySelector('#timer').textContent !== '00:00,00')
  const before = await timer(p)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.waitForSelector(sel('resume'))
  await p.waitForTimeout(900)
  await click(p, 'resume')
  await ready(p, 'office-01')
  await rest(p, 150)
  notes.resumeDelay = (await timer(p)) - before
  assert(notes.resumeDelay < 500)
  const still = await current(p)
  await rest(p, 250)
  assert.deepEqual(await current(p), still)
  await p.keyboard.up('ArrowUp')
  // Playwright's headless Chromium can keep all tabs visible. Exercise the
  // hidden branch directly, separate from the independent window blur.
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.waitForSelector(sel('resume'))
  await p.waitForTimeout(320)
  await p.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await click(p, 'resume')
  await ready(p, 'office-01')
  await rest(p)
  assert.deepEqual(await current(p), still)
  assert(await p.evaluate(() => window.original === document.querySelector('#world')))
  exact.audio = [...audio].sort()
  assert(exact.audio.includes('/audio/office.flac'))
  await click(p, 'pause')
  await click(p, 'menu')
  await p.waitForSelector(sel('office-01'))
  exact.storage = mode !== 'vorher' ? await p.evaluate(() => window.readStorage()) : await p.evaluate(() =>
    Object.fromEntries(
      Object.keys(localStorage)
        .filter((k) => k.startsWith('restlicht:'))
        .sort()
        .map((k) => [k, k === 'restlicht:settings:v1' ? JSON.parse(localStorage[k]) : localStorage[k]]),
    ),
  )
  for (const [k, v] of Object.entries(save)) assert.equal(exact.storage[k], v)
  exact.desktop = [
    'old records',
    'settings',
    'reload',
    'map starts clock',
    'repeat M',
    '5',
    'HUD map',
    'zoom',
    'no map motion',
    'mouse drag',
    'pointer lock',
    'map exits lock',
    'K',
    'I',
    'Escape',
    'paused inputs discarded',
    'XTend resume',
    'retry',
    'movement starts clock',
    'blur',
    'hidden event',
    'stable canvas',
    'audio fetch',
    'menu',
  ]
  await healthy(p)
}
async function touch(browser) {
  const p = await page(
    browser,
    { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    { prefs: { quality: 'Sparsam' } },
  )
  const tap = (act) => p.tap(sel(act))
  await p.goto(url.base)
  await tap('classics')
  await tap('level2')
  await ready(p, 'tunnels')
  const from = (exact.mobileStart = await current(p))
  await tap('crouch')
  await p.waitForFunction(() => last.pose.crouch === 1)
  await shot(p, 'touch')
  await tap('crouch')
  await p.waitForFunction(() => last.pose.crouch === 0)
  const cdp = await p.context().newCDPSession(p)
  const send = (type, points = []) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  await send('touchStart', [
    [75, 630],
    [325, 610],
  ])
  await send('touchMove', [
    [75, 566],
    [280, 625],
  ])
  await p.waitForFunction((a) => last.pose.z < a.z - 0.18 && Math.abs(last.pose.yaw - a.yaw) > 0.05, from)
  await send('touchCancel')
  await rest(p, 1200)
  const stopped = await current(p)
  await rest(p, 200)
  assert.deepEqual(await current(p), stopped)
  exact.touchDelta = [stopped.yaw - from.yaw, stopped.pitch - from.pitch]
  await tap('map')
  await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
  assert(!(await p.locator(sel('crouch')).isVisible()))
  await shot(p, 'touch-map')
  await tap('map')
  await ready(p, 'tunnels')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => last.stats.width > last.stats.height)
  await tap('pause')
  await tap('resume')
  await ready(p, 'tunnels')
  await rest(p)
  assert.deepEqual(await current(p), stopped)
  exact.touch = ['390x844', 'crouch', 'stand', 'two points', 'cancel', 'map', '844x390', 'pause', 'resume']
  await healthy(p)
}
async function corrupt(browser) {
  const p = await page(browser)
  await p.route('**/levels/index.json', (route) => route.fulfill({ status: 503, body: '' }), { times: 1 })
  await p.goto(url.base)
  await click(p, 'reload')
  await click(p, 'theme0')
  await p.route(
    '**/levels/office-01.json',
    async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: (await response.text()) + ' ',
      })
    },
    { times: 1 },
  )
  await click(p, 'office-01')
  await p.getByText('ist beschädigt', { exact: false }).waitFor()
  await p.route('**/chair.glb', (route) => route.fulfill({ status: 200, body: 'invalid glb' }), { times: 1 })
  await click(p, 'retry')
  await p.getByText('chair.glb', { exact: false }).waitFor()
  await click(p, 'retry')
  await ready(p, 'office-01')
  exact.failures = ['catalog 503', 'invalid digest', 'chair.glb malformed', 'retry loaded']
  await healthy(p)
}
await run(async (browser, system) => {
  for (const fn of [controls, touch, corrupt]) {
    console.log(fn.name)
    try {
      await fn(browser)
    } catch (e) {
      for (const context of browser.contexts())
        for (const p of context.pages()) {
          console.error(p.errors, await p.locator('body').innerText())
        }
      throw e
    }
  }
  await writeFile(dir + '/data.json', JSON.stringify({ system, exact, notes }, null, 2) + '\n', {
    flag: 'wx',
  })
  if (mode !== 'vorher') {
    const expected = (await readJSON(reference + '/actions/data.json')).exact
    if (mapKey !== oldKey) {
      const current = await readJSON('docs/engine/wege/aurora/routes.json')
      assert.equal(mapKey, current.results.find((r) => r.id === office.id).key)
      // The floor plan paints the cooler's footprint alongside the original obstacles.
      expected.map.sha = '006e1be31b2310828b6f113952b1bc2c4baa8fda0f5fe6dd5624dce484041cc2'
      expected.storage[mapKey] = expected.storage[oldKey]
      delete expected.storage[oldKey]
    }
    assert.deepEqual(exact, expected)
  }
})
