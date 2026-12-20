import { writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { mode, dest, click, sel, url, run, page } from './env.mjs'

const dir = dest + '/resources'
await mkdir(dest, { recursive: true })
await mkdir(dir)
const data = {
  quality: 'Sparsam',
  warmup: ['office-01', 'airport-01', 'office-01'],
  samples: [],
  failures: [],
}
const check = (condition, message) => {
  if (!condition) data.failures.push(message)
}
const equal = (a, b) => {
  try {
    assert.deepEqual(a, b)
    return true
  } catch {
    return false
  }
}

// Record pending handles and live source IDs, never retain a scene or AudioNode.
function instrument() {
  const sources = new Set(),
    ids = new WeakMap(),
    pending = new Set()
  let counter = 0
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const id = ++counter
    start.apply(this, args)
    sources.add(id)
    ids.set(this, id)
    this.addEventListener('ended', () => sources.delete(id), { once: true })
  }
  // close() can prevent Chromium from delivering a final ended event. Account
  // for immediate successful stops as well, never for a scheduled future stop.
  const stop = AudioBufferSourceNode.prototype.stop
  AudioBufferSourceNode.prototype.stop = function (...args) {
    stop.apply(this, args)
    if ((args[0] ?? 0) <= this.context.currentTime) sources.delete(ids.get(this))
  }
  const enqueue = requestAnimationFrame.bind(window)
  const cancel = cancelAnimationFrame.bind(window)
  window.requestAnimationFrame = (callback) => {
    const key = enqueue((t) => {
      pending.delete(key)
      callback(t)
    })
    pending.add(key)
    return key
  }
  window.cancelAnimationFrame = (key) => {
    pending.delete(key)
    cancel(key)
  }
  window.closedReports = []
  window.restlichtDisposed = (sample) => window.closedReports.push(sample)
  window.measures = () => ({
    pending: pending.size,
    sources: sources.size,
    closed: window.closedReports,
    sameCanvas: window.original === document.querySelector('#world'),
  })
}

async function targets(cdp) {
  const summary = {}
  for (const [name, expression] of Object.entries({
    window: 'window',
    document: 'document',
    canvas: 'document.querySelector("#world")',
    ui: 'document.querySelector("#ui")',
  })) {
    const { result } = await cdp.send('Runtime.evaluate', { expression, objectGroup: 'listeners' })
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', {
      objectId: result.objectId,
      depth: 1,
    })
    summary[name] = listeners.map((l) => (l.useCapture ? 'capture/' : '') + l.type).sort()
  }
  await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'listeners' })
  return summary
}
async function test(browser, system) {
  data.system = system
  const p = await page(browser, {}, { prefs: { quality: data.quality, sound: true } })
  await p.addInitScript(instrument)
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Performance.enable')
  // Playwright installs capture listeners even on an empty page. Compare the
  // final listener set to these exact targets in the same browser session.
  await p.setContent('<canvas id="world"></canvas><main id="ui"></main>')
  await p.waitForSelector('#world')
  data.blank = await targets(cdp)
  await p.goto(url.base)
  await p.waitForSelector(sel('theme0'))
  await p.evaluate(() => {
    window.original = document.querySelector('#world')
  })
  data.before = await targets(cdp)
  const initial = {}
  for (let n = 0; n < 13; n++) {
    const id = n % 2 ? 'airport-01' : 'office-01'
    if (n) {
      await click(p, 'pause')
      await click(p, 'menu')
      await click(p, 'places')
    }
    await click(p, 'theme' + (n % 2))
    await click(p, id)
    await p.waitForSelector('.run')
    await p.waitForFunction(
      (id) =>
        window.last?.id === id &&
        window.measures().sources >= 3 &&
        (window.last.stats.models?.loading ?? 0) === 0,
      id,
    )
    const start = await p.evaluate(() => window.last)
    await p.waitForFunction(
      (s) => window.last.stats.frame > s.stats.frame + 12 && window.last.now - s.now > 350,
      start,
    )
    const mounted = await p.evaluate(() => window.last)
    check(equal(mounted.pose, start.pose), n + ' position before first action')
    if (mode !== 'vorher') {
      check(mounted.app?.publications === start.app?.publications, n + ' unchanged HUD republished')
      check(Number.isFinite(start.app?.publications), n + ' publication probe')
    }
    for (let i = 0; i < 2; i++) {
      await click(p, 'map')
      await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
      await click(p, 'map')
      await p.waitForSelector('.run')
    }
    await p.waitForTimeout(380)
    await cdp.send('HeapProfiler.collectGarbage')
    const listeners = await targets(cdp)
    const metrics = (await cdp.send('Performance.getMetrics')).metrics
    const globalCount = metrics.find((m) => m.name === 'JSEventListeners')?.value
    const { app, stats, external, pose } = await p.evaluate(() => ({
      ...window.last,
      external: window.measures(),
    }))
    const { geometries, textures, models } = stats
    const { pending, sources, sameCanvas } = external
    const row = {
      n,
      id,
      app,
      geometries,
      textures,
      models,
      pending,
      sources,
      sameCanvas,
      globalCount,
      listeners,
    }
    data.samples.push(row)
    console.log(
      n,
      id,
      JSON.stringify([app, geometries, textures, models, pending, sources, sameCanvas, globalCount]),
    )
    check(sameCanvas, n + ' canvas identity')
    check(equal(mounted.pose, pose), n + ' pose changed by map')
    check(sources === 3, n + ' audio sources')
    check(pending === 1, n + ' pending RAF')
    if (mode !== 'vorher') {
      check(app?.subscriptions === 1 && app?.frames === 1, n + ' subscription or RAF ownership')
      check(app?.publications > mounted.app?.publications, n + ' no UI updates after map')
      check(models?.entries > 0 && models.references > 0 && models.loading === 0, n + ' shared models')
    }
    if (n === 1 || n === 2) initial[id] = row
    if (n >= 3) {
      const ref = initial[id]
      for (const field of ['geometries', 'textures', 'models', 'pending', 'sources', 'listeners']) {
        check(equal(row[field], ref[field]), n + ' changed ' + field)
      }
      check(globalCount <= ref.globalCount + 3, n + ' global listener count') // existing tools/browser.mjs bound
    }
  }
  await click(p, 'pause')
  await click(p, 'retry')
  await p.waitForSelector('.run')
  await p.waitForFunction(
    () => document.querySelector('#timer')?.textContent === '00:00,00' && window.measures().sources >= 3,
  )
  await p.waitForTimeout(380)
  data.retry = await p.evaluate(() => ({
    ...window.measures(),
    app: window.last.app,
    models: window.last.stats.models,
  }))
  check(data.retry.sameCanvas && data.retry.pending === 1 && data.retry.sources === 3, 'restart')
  await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
  await p.waitForSelector(sel('resume'))
  await click(p, 'resume')
  await p.waitForSelector('.run')
  for (let i = 1; i <= 2; i++) {
    await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })))
    await p.waitForTimeout(520)
    await cdp.send('HeapProfiler.collectGarbage')
    const state = await p.evaluate(() => window.measures())
    state.listeners = await targets(cdp)
    data['after' + i] = state
    console.log('closed', i, JSON.stringify(state))
    if (mode !== 'vorher') {
      check(
        state.closed.length === 1 && state.closed[0].subscriptions === 0 && state.closed[0].frames === 0,
        'close ' + i,
      )
      check(state.sources === 0 && state.pending === 0, 'audio/RAF after close ' + i)
      check(equal(state.listeners, data.blank), 'listeners after close ' + i)
    }
  }
  check(equal(data.after1, data.after2), 'second teardown changed state')
  data.errors = p.errors
  check(!p.errors.length, 'browser errors')
  await p.close()
}
await run(test)
await writeFile(dir + '/data.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
assert.deepEqual(data.failures, [])
