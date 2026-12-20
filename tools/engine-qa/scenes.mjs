import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import { readJSON, reference, mode, dest, dist, click, sel, pct, desktop, url, run, page } from './env.mjs'

const dir = dest + '/scenes'
await mkdir(dest, { recursive: true })
await mkdir(dir) // Keep raw frames immutable. Reruns need a new output directory.
const data = { desktop, warmup: 18, samples: 60, levels: [], chunks: [], views: [] }
const manifest = await readJSON(dist + '/levels/index.json')
for (const entry of manifest.levels) {
  const bytes = await readFile(dist + entry.file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256)
  const { start, exit, campaign } = JSON.parse(bytes)
  data.levels.push({ ...entry, start, exit, trigger: campaign.trigger })
}
const html = await readFile(dist + '/index.html', 'utf8')
for (const file of (await readdir(dist + '/assets')).filter((f) => /\.(js|css)$/.test(f)).sort()) {
  const b = await readFile(dist + '/assets/' + file)
  data.chunks.push({
    file,
    initial: html.includes('/assets/' + file),
    bytes: b.length,
    gzip: gzipSync(b).length,
  })
}
const file = (view, run) => view + '-' + run + '.png'
const prior = ['nachher', 'probe'].includes(mode) ? await readJSON(reference + '/scenes/data.json') : null
if (prior) assert.deepEqual(data.levels, prior.levels)
const failures = []
function compare(a, b) {
  assert.deepEqual([a.width, a.height], [b.width, b.height])
  let sum = 0,
    large = 0,
    maximum = 0
  for (let i = 0; i < a.data.length; i += 4) {
    let high = 0
    for (let c = 0; c < 3; c++) {
      const delta = Math.abs(a.data[i + c] - b.data[i + c])
      sum += delta
      high = Math.max(high, delta)
    }
    maximum = Math.max(maximum, high)
    if (high > 8) large++
  }
  return { mae: sum / (a.width * a.height * 3), large, maximum }
}
async function scene(browser, level, quality, round) {
  const p = await page(browser, {}, { prefs: { quality } })
  await p.goto(url.base)
  await p.waitForSelector(sel('theme0'))
  await p.evaluate(() => document.fonts.ready)
  const menuMs = await p.evaluate(() => performance.now())
  await click(p, 'theme' + ['office', 'airport', 'tunnels'].indexOf(level.theme))
  await p.waitForSelector(sel(level.id))
  await p.evaluate(
    ({ warmup, samples }) => {
      window.durations = []
      window.calls = []
      let frames = 0,
        before
      const active = () => !!document.querySelector('.run')
      window.plan = ({ now, stats }) => {
        if (!active() || frames > warmup + samples) return
        if (!frames) window.readyMs = performance.now() - window.chosen
        if (frames >= warmup && frames < warmup + samples) {
          window.durations.push(now - before)
          window.calls.push(stats.calls)
        }
        before = now
        frames++
      }
      document.addEventListener('click', () => (window.chosen = performance.now()), {
        once: true,
        capture: true,
      })
    },
    { warmup: data.warmup, samples: data.samples },
  )
  await click(p, level.id)
  await p.waitForFunction((count) => window.calls.length === count, data.samples)
  const measurement = await p.evaluate(() => {
    const gl = document.querySelector('#world').getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      gpu: gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      id: last.id,
      pose: last.pose,
      stats: last.stats,
      readyMs,
      calls,
      durations,
    }
  })
  const { gpu, id, pose, stats, readyMs, calls, durations } = measurement
  assert.equal(id, level.id)
  assert.equal(stats.quality, quality)
  assert.deepEqual(pose, level.start)
  assert.equal(await p.textContent('#timer'), '00:00,00')
  data.gpu = gpu
  const name = id + '-' + quality
  const path = file(name, round)
  const image = PNG.sync.read(await p.screenshot({ path: dir + '/' + path }))
  const { frame, ...steady } = stats
  const row = {
    name,
    round,
    path,
    pose,
    menuMs,
    readyMs,
    ...steady,
    p50: pct(durations, 0.5),
    p95: pct(durations, 0.95),
    calls50: pct(calls, 0.5),
    calls95: pct(calls, 0.95),
  }
  data.views.push(row)
  if (round === 2) row.repeat = compare(PNG.sync.read(await readFile(dir + '/' + file(name, 1))), image)
  if (prior) {
    const baseline = prior.views.find((v) => v.name === name && v.round === 2)
    row.diff = compare(PNG.sync.read(await readFile(reference + '/scenes/' + file(name, 1))), image)
    for (const k of ['width', 'height', 'quality', 'hdr', 'eyeHeight', 'calls50', 'calls95', 'triangles'])
      if (row[k] !== baseline[k]) failures.push([name, k, baseline[k], row[k]])
    if (row.diff.mae > baseline.repeat.mae || row.diff.large > baseline.repeat.large)
      failures.push([name, row.diff, baseline.repeat])
  }
  assert.deepEqual(p.errors, [])
  console.log(name, round, JSON.stringify([row.readyMs, row.p50, row.p95, row.calls50, row.repeat, row.diff]))
  await p.close()
}
await run(async (browser, system) => {
  data.system = system
  for (let round = 1; round <= 2; round++) {
    for (const level of data.levels.filter((l) => l.slot === 1)) {
      for (const quality of ['Hoch', 'Sparsam']) await scene(browser, level, quality, round)
    }
  }
})
data.failures = failures
await writeFile(dir + '/data.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
assert.deepEqual(failures, [])
