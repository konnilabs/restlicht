// Production-browser test. Only regular movement commands cross the application boundary.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'

const [, , source, output, reference] = process.argv
assert(source && output, 'node tools/engine/routes.mjs DIST NEW_OUTPUT_DIRECTORY [REFERENCE_JSON]')
const read = async (file) => JSON.parse(await readFile(file, 'utf8'))
const save = (name, data) => writeFile(join(output, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
const bundle = await build({
  stdin: {
    contents: "export {route} from './src/route';export {levels} from './src/levels'",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  format: 'esm',
})
const { route, levels } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)
const catalog = (await read(join(source, 'levels/index.json'))).levels
assert.deepEqual(
  levels.map((l) => l.id),
  ['office', 'airport', 'tunnels']
)
assert.deepEqual(
  catalog.map((l) => l.id),
  levels.flatMap((l) => [1, 2, 3].map((n) => l.id + '-0' + n))
)
const maps = [...levels, ...(await Promise.all(catalog.map((e) => read(join(source, e.file)))))]
const viewport = { width: 640, height: 420 }
const errors = []
const results = []
await mkdir(dirname(output), { recursive: true })
await mkdir(output)

// Only the test controls browser time. One start tick, then five steps per
// callback. Round down at 8 decimal places to keep 120 Hz substep counts
// stable even in the old ceil(120 * dt) integrator. A 1 ms remainder in the
// idle frame absorbs that rounding in the fixed-rate accumulator.
function install() {
  const request = window.requestAnimationFrame.bind(window)
  const pending = new Map()
  let timestamp = 0,
    token = 0,
    active
  performance.now = () => timestamp
  window.requestAnimationFrame = (cb) => {
    pending.set(++token, cb)
    return token
  }
  window.cancelAnimationFrame = (id) => pending.delete(id)
  function pump() {
    request(pump)
    for (let k = 0; k < (active ? 16 : 1); k++) {
      const current = active
      timestamp += !current ? 1000 / 60 : current.warm ? 1000 / 60 + 1 : !current.frames ? 1000 / 60 : 83.33333333
      const previous = window.last
      for (const [id, cb] of [...pending]) if (pending.delete(id)) cb(timestamp)
      if (current && previous === window.last) active = undefined
    }
  }
  request(pump)
  const original = Storage.prototype.setItem
  window.writes = []
  Storage.prototype.setItem = function (key, value) {
    original.call(this, key, value)
    if (this === localStorage && key.startsWith('restlicht:best:')) window.writes.push({ key, value })
  }
  window.begin = (points) => {
    window.progress = active = { points, warm: true, i: 1, frames: 0, distance: 0, longest: 0 }
  }
  window.restlichtFrame = (sample) => {
    const last = window.last
    window.last = sample
    if (!active) return
    if (active.warm) {
      active.warm = false
      return
    }
    const { x, z, yaw } = sample.pose
    const travel = Math.hypot(x - last.pose.x, z - last.pose.z)
    active.longest = Math.max(active.longest, travel)
    active.distance += travel
    if (++active.frames > 5000) {
      active = undefined
      return
    }
    const path = active.points
    while (active.i + 1 < path.length && Math.hypot(path[active.i].x - x, path[active.i].z - z) < 0.024) active.i++
    const dx = path[active.i].x - x,
      dz = path[active.i].z - z
    const angle = Math.atan2(dx, -dz) + yaw
    const lookX = Math.max(-0.15, Math.min(0.15, Math.atan2(Math.sin(angle), Math.cos(angle))))
    const speed = Math.min(1, 1.9 * Math.hypot(dx, dz))
    return {
      forward: speed * Math.cos(angle - lookX),
      right: speed * Math.sin(angle - lookX),
      turn: 0,
      lookX,
      lookY: 0,
    }
  }
}

const server = await preview({
  configFile: false,
  build: { outDir: resolve(source) },
  preview: { host: '127.0.0.1', port: 0 },
})
let browser, p
try {
  browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  })
  p = await browser.newPage({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' })
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 250))
  })
  await p.addInitScript(install)
  await p.goto('http://127.0.0.1:' + server.httpServer.address().port + '/')
  const click = (action) =>
    p
      .locator('[data-act="' + action + '"]')
      .first()
      .click()
  const best = (action) => p.textContent('[data-act="' + action + '"] .best')
  const screen = (name) => p.waitForSelector('#ui[data-screen="' + name + '"]')
  const inspect = () =>
    p.evaluate(() => {
      const { frames, distance, longest, i, points } = window.progress ?? {}
      return {
        frames,
        distance,
        longest,
        waypoint: i,
        waypoints: points?.length,
        last: window.last,
        writes: window.writes,
      }
    })
  async function ready(index, id, start) {
    await p.waitForSelector('.run')
    await p.waitForFunction(
      ([index, id]) => window.last?.index === index && window.last.id === id && !window.last.tour,
      [index, id]
    )
    const { last } = await inspect()
    assert.deepEqual(last.pose, start)
    assert.ok(last.stats.calls > 0 && last.stats.geometries > 0)
    assert.equal(await p.textContent('#timer'), '00:00,00')
    return last
  }
  await click('sound')
  await click('settings')
  await click('qualitySparsam')
  await click('close')
  await click('classics')
  await click('level0')
  for (const [index, level] of maps.entries()) {
    const { campaign, start, exit, seed, version } = level
    const id = campaign?.id ?? level.id
    const key = campaign
      ? 'restlicht:best:campaign:' + id + ':' + campaign.revision
      : 'restlicht:best:' + id + ':' + seed + ':' + version
    const path = campaign ? (await read('docs/kampagne/' + id + '.json')).report.route : route(level)
    if (campaign) path.push({ x: path.at(-1).x, z: exit.z - 0.18 })
    const last = await ready(index, id, start)
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), key), null)
    console.log(id, 'start')
    await p.evaluate((path) => window.begin(path), path)
    await p.waitForSelector('.resulttime', { timeout: 180000 })
    await p.waitForSelector('.record')
    const run = await inspect()
    assert.equal(run.last.id, id)
    assert.ok(run.distance > 10 && run.longest <= (5 * 3.1) / 60 + 1e-6)
    assert.ok(Math.abs(run.last.pose.x - exit.x) < 1.21 && Math.abs(run.last.pose.z - exit.z) < 0.26)
    assert.equal(run.writes.length, index + 1)
    const write = run.writes.at(-1)
    assert.equal(write.key, key)
    assert.equal(await p.evaluate((key) => localStorage.getItem(key), key), write.value)
    const ms = Number(write.value)
    assert.ok(ms > 0 && Number.isFinite(ms))
    assert.ok(Math.abs(ms - ((run.frames - 1) * 1000) / 12) < 0.01)
    const pad = (n) => String(Math.floor(n)).padStart(2, '0')
    const score = pad(ms / 60000) + ':' + pad((ms / 1000) % 60) + ',' + pad((ms / 10) % 100)
    assert.equal(await p.locator('.resulttime').count(), 1)
    assert.equal(await p.textContent('.resulttime'), score)
    assert.equal(await p.textContent('h2'), 'Ausgang erreicht')
    const stats = () => p.locator('.sheet .option .mono').allTextContents()
    assert.deepEqual(await stats(), ['––:––,––', score, '0'])
    const row = {
      id,
      seed,
      version,
      start: last.pose,
      exit,
      beforeGoal: run.last.pose,
      key,
      ms,
      score,
      writes: 1,
      frames: run.frames,
      metresBeforeGoal: run.distance,
      longestStep: run.longest,
    }
    await p.screenshot({ path: join(output, id + '.jpg'), quality: 87 })
    if (index === 0 || index === 3) {
      await click('retry')
      await ready(index, id, start)
      await click('map')
      await screen('map')
      await p.waitForFunction(() => document.getElementById('timer')?.textContent >= '00:01,00')
      await p.keyboard.press('m')
      await p.waitForSelector('.run')
      await p.evaluate((path) => window.begin(path), path)
      await p.waitForSelector('.resulttime', { timeout: 60000 })
      assert.equal(await p.locator('.resulttime').count(), 1)
      assert.deepEqual(await stats(), [score, score, '1'])
      assert.equal(await p.locator('.record').count(), 0)
      assert.deepEqual((await inspect()).writes, run.writes)
      row.retry = { slower: await p.textContent('.resulttime'), maps: 1, writes: 0 }
      assert.ok(row.retry.slower > score)
    }
    assert.deepEqual(errors, [])
    console.log(row.id, row.score, row.frames, 'OK')
    results.push(row)
    if (index === 2 || index === 11) {
      assert.equal(await p.locator('[data-act=next]').count(), 0)
      await click('menu')
      await screen('menu')
      if (index === 2) {
        for (let i = 0; i < 3; i++) assert.equal(await best('level' + i), results[i].score)
        await click('campaign')
        await click('theme0')
        await click('office-01')
      }
    } else await click('next')
  }
  await p.reload()
  for (let i = 0; i < 3; i++) {
    assert.equal(await best('theme' + i), '3 von 3 geschafft')
    await click('theme' + i)
    for (const r of results.slice(3 + 3 * i, 6 + 3 * i)) assert.equal(await best(r.id), r.score)
    await click('places')
  }
  await click('classics')
  for (let i = 0; i < 3; i++) assert.equal(await best('level' + i), results[i].score)
  assert.deepEqual(await p.evaluate(() => window.writes), [])
  assert.deepEqual(errors, [])
  await save('routes.json', {
    browser: browser.version(),
    viewport,
    source,
    stepMs: 83.33333333,
    quality: 'Sparsam',
    sound: false,
    serviceWorkers: 'block',
    reloaded: true,
    results,
  })
  if (reference) {
    const before = await read(reference)
    assert.deepEqual(before.viewport, viewport)
    assert.equal(before.stepMs, 83.33333333)
    assert.equal(before.results.length, results.length)
    const comparison = results.map((r, i) => {
      const b = before.results[i]
      for (const k of ['id', 'seed', 'version', 'start', 'exit', 'key', 'score', 'writes', 'frames'])
        assert.deepEqual(r[k], b[k], r.id + ' ' + k)
      assert.equal(r.retry?.maps, b.retry?.maps)
      assert.equal(r.retry?.writes, b.retry?.writes)
      const ms = Math.abs(r.ms - b.ms)
      const metres = Math.abs(r.metresBeforeGoal - b.metresBeforeGoal)
      const position = Math.hypot(r.beforeGoal.x - b.beforeGoal.x, r.beforeGoal.z - b.beforeGoal.z)
      const yaw = Math.abs(r.beforeGoal.yaw - b.beforeGoal.yaw)
      assert.ok(ms < 0.01 && metres <= 3.1 / 60 && position <= 3.1 / 60 && yaw <= 2.25 / 60)
      return { id: r.id, ms, metres, position, yaw }
    })
    await save('comparison.json', { reference, comparison })
  }
} catch (error) {
  console.error(error)
  if (p)
    await save('error.json', {
      error: error.stack,
      errors,
      results,
      debug: await p
        .evaluate(() => ({
          last: window.last,
          screen: document.querySelector('#ui')?.dataset.screen,
          writes: window.writes,
          body: document.body.innerText,
          frames: window.progress?.frames,
          waypoint: window.progress?.i,
        }))
        .catch(() => null),
    })
  process.exitCode = 1
} finally {
  await browser?.close()
  await server.close()
}
