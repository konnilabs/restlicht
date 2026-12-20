import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import manifest from '../public/assets/models/manifest.json' with { type: 'json' }

const url = process.env.GAME_URL || 'http://127.0.0.1:8082/'
const chromiumOptions = {
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
}
// An optional comparison run under battery power. Only seed the temporary
// test profile. The normal test keeps Chromium's default frame scheduling.
const profile = process.argv.includes('--benchmark') ? await mkdtemp(join(tmpdir(), 'restlicht-')) : null
if (profile) {
  const prefs = JSON.stringify({ performance_tuning: { battery_saver_mode: { state: 0 } } })
  await mkdir(join(profile, 'Default'))
  for (const file of ['Local State', 'Default/Preferences']) await writeFile(join(profile, file), prefs)
}
const browser = profile
  ? (await chromium.launchPersistentContext(profile, chromiumOptions)).browser()
  : await chromium.launch(chromiumOptions)
const report = {
  browser: 'Chromium ' + browser.version(), url, routes: [], memory: [], checks: [],
  batterySaver: profile ? 'off in temporary profile' : 'browser default',
}
const errors = []
const names = ['office', 'airport', 'tunnels']
const selector = (a) => '[data-act="' + a + '"]'
await mkdir('docs', { recursive: true })
await mkdir('.tmp', { recursive: true })
const script = await build({
  stdin: {
    contents: `
  import {levels} from './src/levels'
  import {driver} from './src/route'
  let drive, last

  window.restlichtFrame=({index,pose,now,stats})=>{
    window.pose=pose
    window.stats=stats
    if(!drive)return
    if(last!==undefined) window.samples.push({dt:now-last,calls:stats.calls})
    last=now
    return drive(pose)
  }
  window.beginDrive=index=>{
    window.samples=[]
    last=undefined
    drive=driver(levels[index])
  }
  window.endDrive=()=>{ drive=null }
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  write: false,
})
function bind(page) {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  page.setDefaultTimeout(9500)
  return async (a) => page.locator(selector(a)).first().click()
}
async function shot(page, name) {
  await page.screenshot({ path: 'docs/' + name + '.jpg', quality: 92 })
}
function waitForCrouch(page, down) {
  // Both the simulated body and the rendered eye must complete the transition.
  return page.waitForFunction((down) =>
    window.pose.crouch === Number(down) && Math.abs(window.stats.eyeHeight - (down ? 1.02 : 1.62)) < 0.01,
    down
  )
}
async function validCanvas(page) {
  const { data } = PNG.sync.read(await page.screenshot())
  let diff = 0
  for (let i = 0; i < 500; i++) {
    const index = Math.floor((data.length / 4) * (0.3 + (0.4 * i) / 500)) * 4
    diff += Math.abs(data[index] - data[index + 56])
  }
  assert(diff > 100, 'Leere 3D-Ansicht')
}
const percentile = (v, part) => Number(v.toSorted((a, b) => a - b)[Math.floor(v.length * part)].toFixed(2))
async function desktop() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const click = bind(page)
  await page.addInitScript({ content: script.outputFiles[0].text })
  await page.goto(url)
  await page.waitForSelector('.cards')
  await page.evaluate(() => document.fonts.ready)
  await shot(page, 'menu')
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null)
  await click('help')
  await page.waitForSelector('.explainer')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.cards')
  await click('settings')
  await page.locator('[data-option=fov]').fill('90')
  await page.locator('[data-option=bob]').fill('44')
  await click('qualitySparsam')
  await page.waitForSelector('[data-act=qualitySparsam].active')
  await click('calm')
  await page.waitForSelector('[data-act=calm][aria-checked=true]')
  await page.reload()
  await click('settings')
  assert.equal(await page.inputValue('[data-option=fov]'), '90')
  assert.equal(await page.inputValue('[data-option=bob]'), '44')
  await click('close')
  await click('classics')
  await click('level0')
  await page.waitForSelector('.run')
  await page.waitForFunction(() => window.stats?.quality === 'Sparsam')
  await page.evaluate(() => (window.canvasRef = document.querySelector('#world')))
  const start = await page.evaluate(() => window.pose)
  assert.equal(start.crouch, 0)
  assert.equal(await page.textContent('#timer'), '00:00,00')
  await page.keyboard.down('ShiftLeft')
  await waitForCrouch(page, true)
  await page.waitForFunction(() => {
    const timer = document.querySelector('#timer')?.textContent
    return timer && timer !== '00:00,00'
  })
  assert.deepEqual(await page.evaluate(() => [window.pose.x, window.pose.z]), [start.x, start.z])
  await page.keyboard.down('ShiftRight')
  await page.keyboard.up('ShiftLeft')
  // Allow enough simulation frames to detect an erroneous release of both keys.
  const heldAt = await page.evaluate(() => ({ frame: window.stats.frame, time: performance.now() }))
  await page.waitForFunction(
    ({ frame, time }) => window.stats.frame >= frame + 3 && performance.now() - time > 300,
    heldAt
  )
  assert(await page.evaluate(() => window.pose.crouch >= 0.99), 'Rechte Umschalttaste hält die Hocke')
  await page.keyboard.up('ShiftRight')
  await waitForCrouch(page, false)
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction((z) => window.pose.z < z - 0.08, start.z)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.press('m')
  await page.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
  const time = await page.textContent('#timer')
  await page.waitForFunction((t) => document.querySelector('#timer').textContent !== t, time)
  await shot(page, 'map')
  await page.keyboard.press('5')
  await page.waitForSelector('.run')
  await page.mouse.move(900, 600)
  await page.mouse.down()
  await page.mouse.move(960, 605, { steps: 5 })
  await page.mouse.up()
  await page.waitForFunction(() => Math.abs(window.pose.yaw) > 0.1)
  await page.mouse.click(840, 600)
  await page.waitForTimeout(140)
  report.pointerLock = await page.evaluate(() => document.pointerLockElement === document.querySelector('#world'))
  if (report.pointerLock) {
    await page.keyboard.press('m')
    await page.waitForSelector('.map')
    await page.keyboard.press('5')
    await page.waitForSelector('.run')
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector(selector('resume'))
  await click('settings')
  await page.locator('[data-option=fov]').fill('78')
  await page.locator('[data-option=bob]').fill('55')
  await page.waitForTimeout(250)
  await shot(page, 'settings')
  await click('defaults')
  await page.waitForSelector('[data-act=qualityHoch].active')
  await click('close')
  await click('resume')
  await page.waitForFunction(() => window.stats?.quality === 'Hoch')
  assert(await page.evaluate(() => window.canvasRef === document.querySelector('#world')))
  await page.keyboard.down('ShiftRight')
  await waitForCrouch(page, true)
  const blurTime = await page.textContent('#timer')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.waitForSelector(selector('resume'))
  await page.waitForTimeout(650)
  await click('resume')
  await page.waitForSelector('.run')
  const resumed = await page.textContent('#timer')
  const seconds = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3).replace(',', '.'))
  assert(seconds(resumed) - seconds(blurTime) < 0.55, 'Zeitsprung nach Pause')
  // A blur may swallow keyup. Standing must recover before that event arrives.
  await waitForCrouch(page, false)
  await page.keyboard.up('ShiftRight')
  report.checks.push('Ducken per Shift links/rechts, gleichzeitig halten, Uhrstart durch Ducken, Loslassen und Fokusverlust')
  await click('pause')
  await click('retry')
  await page.waitForSelector('.run')
  report.gpu = await page.evaluate(() => {
    const gl = document.querySelector('#world').getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  report.checks.push(
    'Settings, FOV, Bobbing, Grafik, Storage, Karte, M/5, Uhr, Maus, Pfeiltasten, Pause, Blur, Neustart, stabile Canvas'
  )
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 3; i++) {
      if (i !== 0) await click('next')
      if (i === 0 && round !== 0) await click('level0')
      await page.waitForSelector('.run')
      await page.waitForFunction(
        (n) => document.querySelector('.hudclock .micro')?.textContent.toLowerCase() === n,
        names[i]
      )
      await page.waitForTimeout(1100)
      await validCanvas(page)
      const mem = await page.evaluate(() => ({
        ...window.stats,
        timer: document.querySelector('#timer').textContent,
      }))
      assert.equal(mem.timer, '00:00,00')
      assert.equal(mem.width, 1920)
      assert.equal(mem.height, 1080)
      assert.equal(mem.quality, 'Hoch')
      await cdp.send('HeapProfiler.collectGarbage')
      const listeners = (await cdp.send('Performance.getMetrics')).metrics.find(
        (m) => m.name === 'JSEventListeners'
      )?.value
      report.memory.push({
        name: names[i],
        round: round + 1,
        listeners,
        textures: mem.textures,
        geometries: mem.geometries,
      })
      await page.evaluate((i) => window.beginDrive(i), i)
      await page.waitForSelector('.resulttime', { timeout: 55000 })
      const { samples, position, stats, statsText } = await page.evaluate(() => {
        window.endDrive()
        return {
          samples: window.samples,
          position: window.pose,
          stats: window.stats,
          statsText: document.querySelector('.sheet').innerText,
        }
      })
      assert(position.z < 1.46)
      assert(statsText.includes('Kartenaufrufe'))
      if (round === 1) assert(!statsText.includes('––:––'))
      if (round === 0) await shot(page, 'result-' + names[i])
      const measured = samples.slice(15)
      const values = measured.map((s) => s.dt)
      const row = {
        name: names[i],
        round: round + 1,
        msMedian: percentile(values, 0.5),
        msP95: percentile(values, 0.95),
        callsMedian: percentile(
          measured.map((s) => s.calls),
          0.5
        ),
        callsMax: Math.max(...measured.map((s) => s.calls)),
        frames: measured.length,
        width: stats.width,
        height: stats.height,
        quality: stats.quality,
        hdr: stats.hdr,
        time: await page.textContent('.resulttime'),
      }
      console.log(row)
      report.routes.push(row)
    }
    await click('menu')
    await page.waitForSelector('.cards')
    assert(!(await page.textContent('.cards')).includes('Keine Bestzeit'))
  }
  for (let i = 0; i < 3; i++) {
    const a = report.memory[i],
      b = report.memory[i + 3]
    assert(b.textures <= a.textures + 1 && b.geometries <= a.geometries + 1, JSON.stringify(report.memory))
    assert(b.listeners <= a.listeners + 3, JSON.stringify(report.memory))
  }
  report.checks.push('6 Zielläufe, Ergebnisse, Bestzeiten, Speicher, Listener, Levelwechsel')
  const cachedPaths = await page.evaluate(async () => {
    const key = (await caches.keys()).find((k) => k.startsWith('restlicht-pwa-'))
    return (await (await caches.open(key)).keys()).map((request) => new URL(request.url).pathname)
  })
  assert(cachedPaths.length >= 35)
  for (const { file } of Object.values(manifest.models))
    assert(cachedPaths.includes('/' + file), file)
  for (const view of ['rail', 'canal', 'towers'])
    assert(cachedPaths.includes('/assets/city/' + view + '.jpg'), view)
  for (const texture of ['apron', 'dawn'])
    assert(cachedPaths.includes('/assets/airfield/' + texture + '.jpg'), texture)
  report.precache = cachedPaths.length
  const audio = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 24000, 24000)
    const result = {}
    for (const id of ['office', 'airport', 'tunnels', 'steps', 'drops']) {
      const res = await fetch('/audio/' + id + '.flac')
      const data = await ctx.decodeAudioData(await res.arrayBuffer())
      const pcm = data.getChannelData(0)
      let total = 0
      for (const value of pcm) total += value * value
      result[id] = { duration: data.duration, rms: Math.sqrt(total / pcm.length) }
    }
    return result
  })
  for (const sample of Object.values(audio)) assert(sample.rms > 0.0001)
  report.audio = audio
  report.checks.push('Alle fünf lokalen FLAC-Dateien dekodiert und auf Pegel geprüft')
  await page.context().setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await click('classics')
  for (let i = 0; i < 3; i++) {
    await click('level' + i)
    await page.waitForSelector('.run')
    await click('pause')
    await click('menu')
  }
  report.checks.push('Offline-Reload und alle Levels offline gestartet')
  await page.close()
}
async function mobile() {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const click = bind(p)
  await p.addInitScript({ content: script.outputFiles[0].text })
  await p.goto(url)
  await p.waitForSelector('.cards')
  await p.evaluate(() => document.fonts.ready)
  await shot(p, 'mobile')
  await p.tap(selector('classics'))
  await p.tap(selector('level2'))
  await p.waitForSelector('.run')
  await p.waitForFunction(() => window.stats)
  const from = await p.evaluate(() => window.pose)
  const crouch = selector('crouch')
  await p.waitForSelector(crouch + '[aria-pressed=false]')
  await p.tap(crouch)
  await p.waitForSelector(crouch + '[aria-pressed=true]')
  await waitForCrouch(p, true)
  await shot(p, 'mobile-crouch')
  await p.tap(crouch)
  await p.waitForSelector(crouch + '[aria-pressed=false]')
  await waitForCrouch(p, false)
  const cdp = await p.context().newCDPSession(p)
  const touch = async (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  await touch('touchStart', [
    [75, 630],
    [325, 610],
  ])
  await touch('touchMove', [
    [75, 566],
    [280, 625],
  ])
  await p.waitForFunction((a) => window.pose.z < a.z - 0.18 && Math.abs(window.pose.yaw - a.yaw) > 0.05, from)
  await touch('touchEnd', [])
  await p.tap(selector('map'))
  await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
  assert(!(await p.locator(crouch).isVisible()))
  await shot(p, 'mobile-map')
  await click('map')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => window.stats.width > window.stats.height)
  await p.waitForSelector(crouch + '[aria-pressed=false]')
  await p.tap(selector('pause'))
  await p.waitForSelector(selector('resume'))
  assert(!(await p.locator(crouch).isVisible()))
  await click('resume')
  await p.waitForSelector('.run')
  report.checks.push('Touch-Ducken und Aufstehen, aria-pressed, Taste auf Karte und in Pause ausgeblendet')
  report.checks.push('Touch 390 × 844, zwei Kontakte, Karte, Pause, Wechsel zu 844 × 390')
  await p.close()
}
async function failure() {
  const p = await browser.newPage({ serviceWorkers: 'block' })
  const pageErrors = []
  p.on('pageerror', (err) => pageErrors.push(err.message))
  await p.route('**/chair.glb', (r) => r.fulfill({ status: 404, body: '' }))
  await p.goto(url)
  await p.click(selector('classics'))
  await p.click(selector('level0'))
  await p.getByText('Modell fehlt oder ist beschädigt', { exact: false }).waitFor()
  await p.unroute('**/chair.glb')
  await p.click(selector('retry'))
  await p.waitForSelector('.run')
  assert.deepEqual(pageErrors, [])
  report.checks.push('Fehlendes GLB korrekt gemeldet, erneuter Start nach Behebung')
  await p.close()
}
try {
  await desktop()
  await mobile()
  await failure()
  assert.deepEqual(errors, [])
  console.log(report)
  await writeFile(profile ? 'docs/benchmark.json' : 'docs/browser.json', JSON.stringify(report, null, 2) + '\n')
} catch (error) {
  console.error(error, errors)
  for (const ctx of browser.contexts())
    for (const p of ctx.pages()) {
      console.log(
        p.url(),
        await p
          .locator('body')
          .innerText()
          .catch(() => ''),
        await p.evaluate(() => [window.pose, window.stats]).catch(() => null)
      )
      await p.screenshot({ path: '.tmp/failure.jpg' }).catch(() => {})
    }
  process.exitCode = 1
} finally {
  await browser.close()
  if (profile) await rm(profile, { recursive: true, force: true })
}
