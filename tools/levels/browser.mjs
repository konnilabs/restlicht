import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { build } from 'esbuild'

const base = process.env.GAME_URL || 'http://127.0.0.1:8082/'
const safari = process.argv.includes('--webkit')
const offline = !process.argv.includes('--online')
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
    })
const errors = []
const report = { browser: (safari ? 'WebKit ' : 'Chromium ') + browser.version(), offline, maps: [], checks: [] }
const click = (p, action) =>
  p
    .locator('[data-act="' + action + '"]')
    .first()
    .click()
const ready = (p, id, since = -1) =>
  p.waitForFunction(
    ([expected, before]) =>
      window.last?.id === expected && window.last.stats.frame > before && !!document.querySelector('.run'),
    [id, since]
  )
const current = (p) => p.evaluate(() => window.last)

async function page(options = {}) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, ...options })
  p.setDefaultTimeout(30000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('restlicht:settings:v1', JSON.stringify({ sound: false, quality: 'Sparsam' }))
    window.restlichtFrame = (sample) => {
      window.last = sample
      return window.drive?.(sample)
    }
  })
  return p
}

// Force a bad index, a tampered payload and a GLB response completing after
// cancellation. Observe the actual selected frame, not only the screen text.
async function interruptions() {
  const p = await page({ serviceWorkers: 'block' })
  const maps = []
  p.on('request', (r) => {
    const path = new URL(r.url()).pathname
    if (path.startsWith('/levels/') && path !== '/levels/index.json') maps.push(path)
  })
  await p.route('**/levels/index.json', (r) => r.fulfill({ status: 503, body: '' }), { times: 1 })
  await p.goto(base)
  await p.waitForSelector('[data-act=reload]')
  await click(p, 'classics')
  await p.waitForSelector('[data-act=level0]')
  await click(p, 'campaign')
  await click(p, 'reload')
  await click(p, 'theme0')
  assert.deepEqual(maps, [])

  // Still valid JSON with identical semantics. Only the byte digest can catch the trailing space.
  await p.route(
    '**/levels/office-01.json',
    async (r) => {
      const response = await r.fetch()
      await r.fulfill({ status: 200, contentType: 'application/json', body: (await response.text()) + ' ' })
    },
    { times: 1 }
  )
  await click(p, 'office-01')
  await p.getByText('ist beschädigt', { exact: false }).waitFor()
  const gate = Promise.withResolvers()
  await p.route(
    '**/panel.glb',
    async (r) => {
      await gate.promise
      await r.continue()
    },
    { times: 1 }
  )
  const pending = p.waitForRequest('**/panel.glb')
  await click(p, 'retry')
  const panel = await pending
  const completed = panel.response()
  await click(p, 'menu')
  await click(p, 'places')
  await click(p, 'theme1')
  await click(p, 'airport-01')
  await ready(p, 'airport-01')
  gate.resolve()
  // The selected scene must survive both an actual network cancellation and a late response.
  const response = await completed
  if (response) {
    assert.equal(response.status(), 200)
    await response.finished()
  } else assert.match(panel.failure()?.errorText ?? '', /abort|cancel/i)
  const before = (await current(p)).stats.frame
  await p.waitForFunction((n) => window.last.stats.frame >= n + 30, before)
  assert.equal((await current(p)).id, 'airport-01')
  assert.deepEqual(maps, ['/levels/office-01.json', '/levels/office-01.json', '/levels/airport-01.json'])
  report.checks.push(
    'Katalogfehler und Klassiker',
    'Dateiintegrität',
    'Nur gewählte Karte geladen',
    response ? 'Verspätete GLB-Antwort nach Themenwechsel' : 'GLB-Download beim Themenwechsel abgebrochen'
  )
  await p.close()
}

// Exercise the real clock, input, result screen, persistent score and next-level
// action with the existing independent raster driver. No test code enters dist.
async function finishFirst(p) {
  const script = await build({
    stdin: {
      contents: `
        import { driver } from './src/route'
        import level from './public/levels/office-01.json'
        const command = driver(level)
        window.drive = ({ id, pose }) => id === 'office-01' ? command(pose) : undefined
      `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'iife',
    write: false,
  })
  await p.addScriptTag({ content: script.outputFiles[0].text })
  await click(p, 'theme0')
  await click(p, 'office-01')
  await p.waitForSelector('.resulttime', { timeout: 150000 })
  const score = await p.textContent('.resulttime')
  await p.waitForSelector('.record')
  await click(p, 'next')
  await ready(p, 'office-02')
  await click(p, 'pause')
  await click(p, 'menu')
  await p.waitForSelector('[data-act=office-01]')
  assert.equal((await p.textContent('[data-act=office-01] .best')).trim(), score)
  await p.reload({ waitUntil: 'domcontentloaded' })
  await p.waitForSelector('[data-act=theme0]')
  assert.match(await p.textContent('[data-act=theme0] .best'), /^1 von /)
  await click(p, 'theme0')
  await p.waitForSelector('[data-act=office-01]')
  assert.equal((await p.textContent('[data-act=office-01] .best')).trim(), score)
  assert.match(await p.textContent('[data-act=office-02] .best'), /Keine Bestzeit/)
  report.checks.push('Office 01 bis zum Ziel, Ergebnis, Nächstes Level und Bestzeit nach Neustart')
  report.driverTime = score
}

async function tour() {
  const p = await page()
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 360))
  })
  await p.goto(base)
  await p.waitForSelector('[data-act=theme0]')
  if (offline) {
    await p.waitForFunction(() => !!navigator.serviceWorker?.controller)
    await p.context().setOffline(true)
    await p.reload({ waitUntil: 'domcontentloaded' })
    await p.waitForSelector('[data-act=theme0]')
    report.checks.push('Neustart ohne Netzwerk und alle Karten offline')
  }
  for (const [theme, name] of ['office', 'airport', 'tunnels'].entries()) {
    await click(p, 'theme' + theme)
    await p.waitForSelector('.routes button')
    const ids = await p.locator('.routes button').evaluateAll((buttons) => buttons.map((b) => b.dataset.act))
    assert.ok(ids.length >= 3)
    for (const [i, id] of ids.entries()) {
      assert.equal(id, name + '-' + String(i + 1).padStart(2, '0'))
      await click(p, id)
      await ready(p, id)
      const { pose, stats } = await current(p)
      assert.ok(stats.geometries > 0 && stats.calls > 0)
      const row = { id, geometries: stats.geometries, textures: stats.textures }
      if (!i) {
        await p.keyboard.down('w')
        await p.waitForFunction(({ x, z }) => Math.hypot(window.last.pose.x - x, window.last.pose.z - z) > 0.2, pose)
        await p.keyboard.up('w')
        await p.keyboard.press('m')
        await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
        await click(p, 'zoom')
        await p.waitForSelector('.mapview.detail')
        await click(p, 'zoom')
        await p.waitForSelector('.mapview:not(.detail)')
        await p.keyboard.press('5')
        await p.waitForSelector('.run')
        await click(p, 'pause')
        const before = (await current(p)).stats.frame
        await click(p, 'retry')
        await ready(p, id, before)
        const restart = await current(p)
        assert.deepEqual(restart.pose, pose)
        assert.equal(await p.textContent('#timer'), '00:00,00')
        assert.ok(restart.stats.textures <= stats.textures + 1, 'Texturen nach Neustart')
        assert.ok(restart.stats.geometries <= stats.geometries + 1, 'Geometrien nach Neustart')
        row.restart = { geometries: restart.stats.geometries, textures: restart.stats.textures }
      }
      console.log(row)
      report.maps.push(row)
      await click(p, 'pause')
      await click(p, 'menu')
      await p.waitForSelector('[data-act="' + id + '"]')
    }
    await click(p, 'places')
  }
  report.checks.push(
    'Alle Themen und Karten',
    'Gehen, Karte, Zoom, Pause und Neustart je Thema',
    'Startpose, Uhr und GPU-Ressourcen nach Neustart'
  )
  if (process.argv.includes('--finish')) await finishFirst(p)
  // Classics live outside the campaign's .routes list. Open them from the
  // same offline context so a model used only by the classic can fail here.
  await p.reload({ waitUntil: 'domcontentloaded' })
  await click(p, 'classics')
  for (const [i, id] of ['office', 'airport', 'tunnels'].entries()) {
    await click(p, 'level' + i)
    await ready(p, id)
    const { stats } = await current(p)
    assert.ok(stats.geometries > 0 && stats.calls > 0)
    report.maps.push({ id, geometries: stats.geometries, textures: stats.textures })
    await click(p, 'pause')
    await click(p, 'menu')
    await p.waitForSelector('[data-act=level0]')
  }
  report.checks.push('Alle drei Klassiker geladen und zur Levelwahl zurückgekehrt')
  await p.close()
}
try {
  await interruptions()
  await tour()
  assert.deepEqual(errors, [])
  if (offline && !process.argv.includes('--no-report')) {
    await mkdir('docs/kampagne', { recursive: true })
    await writeFile(
      'docs/kampagne/' + (safari ? 'webkit' : 'browser') + '.json',
      JSON.stringify(report, null, 2) + '\n'
    )
  }
  console.log(report.checks)
} catch (error) {
  console.error(error, errors)
  for (const context of browser.contexts())
    for (const p of context.pages())
      console.error(
        await p
          .locator('body')
          .innerText({ timeout: 1000 })
          .catch(() => '')
      )
  process.exitCode = 1
} finally {
  await browser.close()
}
