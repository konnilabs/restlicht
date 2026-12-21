import { observeStorage } from '../engine/storage-observer.mjs'
import { writeFile, mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { mode, reference, readJSON, dest, click, sel, url, run, page } from './env.mjs'
const dir = dest + '/results'
await mkdir(dest, { recursive: true })
await mkdir(dir)
const key = 'restlicht:best:office:2117:2'
const data = { stepMs: 50, key, id: 'office', runs: [] }
// The offline route finder provides input only, just like tools/browser.mjs.
const script = await build({
  stdin: {
    contents: `
    import {driver} from './src/route'
    import levels from './src/classics.json'
    window.startDrive=()=>{
      const drive=driver(levels[0])
      window.commands=0
      window.plan=({pose,id})=>{
        if(id!=='office')throw Error('wrong id')
        window.commands++
        return drive(pose)
      }
    }
  `,
    resolveDir: resolve('.'),
  },
  bundle: true,
  format: 'iife',
  write: false,
})
function observer(dt) {
  const raf = window.requestAnimationFrame.bind(window)
  let t = 0,
    last
  performance.now = () => t
  window.requestAnimationFrame = (fn) =>
    raf((stamp) => {
      if (last !== stamp) {
        t += dt
        last = stamp
      }
      fn(t)
    })
  const original = Storage.prototype.setItem
  window.writes = []
  Storage.prototype.setItem = function (name, value) {
    const out = original.call(this, name, value)
    if (this === localStorage && name.startsWith('restlicht:best:')) window.writes.push([name, value])
    return out
  }
  window.entries = 0
  let showing = false
  new MutationObserver(() => {
    const next = !!document.querySelector('.resulttime')
    if (!showing && next) window.entries++
    showing = next
  }).observe(document, { childList: true, subtree: true })
}
await run(async (browser, system) => {
  data.system = system
  const p = await page(browser, {}, { prefs: { quality: 'Sparsam' } })
  if (mode !== 'vorher') await p.addInitScript(observeStorage)
  await p.addInitScript(observer, data.stepMs)
  await p.addInitScript({ content: script.outputFiles[0].text })
  await p.goto(url.base)
  await click(p, 'classics')
  await click(p, 'level0')
  for (let n = 0; n < 3; n++) {
    if (n) await click(p, 'retry')
    await p.waitForSelector('.run')
    await p.waitForFunction(() => window.last?.id === 'office')
    const before = await p.evaluate(() => last.stats.frame)
    await p.waitForFunction((frame) => last.stats.frame >= frame + 10, before)
    assert.equal(await p.textContent('#timer'), '00:00,00')
    if (n === 1) {
      await click(p, 'map')
      await p.waitForFunction(() => document.querySelector('#timer').textContent.startsWith('00:02'))
      await p.keyboard.press('m')
      await p.waitForSelector('.run')
    }
    await p.evaluate(() => window.startDrive())
    await p.waitForSelector('.resulttime', { timeout: 45000 })
    await p.waitForTimeout(100)
    const result = await p.evaluate(async (key) => {
      window.plan = null
      return {
        display: document.querySelector('.resulttime').textContent,
        record: !!document.querySelector('.record'),
        info: Array.from(document.querySelectorAll('.sheet .option .mono'), (el) => el.textContent),
        stored: window.readStorage ? (await window.readStorage())[key] : localStorage.getItem(key),
        commands: window.commands,
        entries: window.entries,
        writes: window.records?.map(r => [r.key, r.value]) ?? window.writes,
        pose: last.pose,
      }
    }, key)
    console.log(n, result)
    data.runs.push(result)
    const first = data.runs[0]
    assert.equal(result.entries, n + 1)
    assert.equal(result.record, n === 0)
    assert(+result.stored > 0)
    assert.deepEqual(result.writes, [[key, first.stored]])
    assert.equal(result.stored, first.stored)
    assert.deepEqual(result.info, [n === 0 ? '––:––,––' : first.display, first.display, n === 1 ? '1' : '0'])
    if (n === 1) assert(result.display > first.display)
    else assert.equal(result.display, first.display)
    assert(result.pose.z < 1.46)
    if (n === 0) await p.screenshot({ path: dir + '/first.png' })
  }
  await click(p, 'next')
  await p.waitForFunction(() => window.last?.id === 'airport')
  await click(p, 'pause')
  await click(p, 'menu')
  await p.waitForSelector(sel('level0'))
  assert((await p.textContent(sel('level0'))).includes(data.runs[0].display))
  await p.reload()
  await click(p, 'classics')
  await p.waitForSelector(sel('level0'))
  assert((await p.textContent(sel('level0'))).includes(data.runs[0].display))
  assert.equal(await p.evaluate(async (k) => window.readStorage ? (await window.readStorage())[k] : localStorage.getItem(k), key), data.runs[0].stored)
  assert.deepEqual(p.errors, [])
  data.next = 'airport'
  data.reload = true
  await p.close()
})
await writeFile(dir + '/data.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
if (mode !== 'vorher') {
  const prior = await readJSON(reference + '/results/data.json')
  assert.equal(data.key, prior.key)
  for (const [i, result] of data.runs.entries()) {
    const old = prior.runs[i]
    for (const field of ['entries', 'record']) assert.equal(result[field], old[field])
    assert.equal(result.writes.length, old.writes.length)
    assert.equal(result.info[2], old.info[2])
    assert.equal(result.stored, old.stored)
  }
}
