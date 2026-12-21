// The same UI exercised in two tabs, without privileged game-state access.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { observeStorage } from './storage-observer.mjs'

const server = process.env.GAME_URL
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 5374, hmr: false },
      logLevel: 'error',
    })
await server?.listen()
const url = process.env.GAME_URL ?? server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chromium' })
const errors = []
const settingsKey = 'restlicht:settings:v1'
const { id, revision } = JSON.parse(await readFile('public/levels/index.json', 'utf8')).levels[0]
const bestKey = 'restlicht:best:campaign:' + id + ':' + revision
const click = (p, action) =>
  p
    .locator('[data-act="' + action + '"]')
    .first()
    .click()
const data = async (p) => {
  await click(p, 'settings')
  await click(p, 'data')
}
const records = (p) => p.evaluate(() => window.readStorage())
const status = (p, msg) => p.locator('[role=status]').filter({ hasText: msg }).waitFor()
const open = async (p, buffer) => {
  const request = p.waitForEvent('filechooser')
  await click(p, 'importData')
  const picker = await request
  await picker.setFiles({ name: 'data.json', mimeType: 'application/json', buffer })
}
const save = (ms, fov = 85) =>
  Buffer.from(
    JSON.stringify({
      format: 'restlicht-engine-save',
      formatVersion: 1,
      gameId: 'restlicht',
      schemaVersion: 1,
      data: { settings: { fov }, bestTimes: [{ type: 'campaign', levelId: id, revision, timeMs: ms }] },
    })
  )
async function page(context) {
  const p = await context.newPage()
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.addInitScript(observeStorage)
  return p
}
async function load(p) {
  await p.goto(url)
  await p.waitForSelector('[data-act=theme0]')
}
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const a = await page(context)
  await a.addInitScript(
    ({ settingsKey, bestKey }) => {
      localStorage.setItem(settingsKey, JSON.stringify({ sound: false, fov: 75 }))
      localStorage.setItem(bestKey, '60000')
    },
    { settingsKey, bestKey }
  )
  await load(a)
  assert.equal((await records(a))[bestKey], '60000')
  const b = await page(context)
  await load(b)
  await Promise.all([click(a, 'settings'), click(b, 'settings')])
  await Promise.all([a.locator('[data-option=fov]').fill('90'), b.locator('[data-option=bob]').fill('25')])
  const prefs = (await records(a))[settingsKey]
  assert.equal(prefs.bob, 25)
  assert.equal(prefs.fov, 90)
  assert.equal(prefs.sound, false)
  await Promise.all([click(a, 'data'), click(b, 'data')])
  await open(a, Buffer.from('{"format":'))
  await status(a, 'unvollständig')
  await open(a, save(48000))
  await click(a, 'cancelData')
  assert.equal((await records(a))[bestKey], '60000')
  await Promise.all([open(a, save(48000)), open(b, save(52000))])
  await Promise.all([click(a, 'applyData'), click(b, 'applyData')])
  await Promise.all([status(a, 'abgeschlossen'), status(b, 'abgeschlossen')])
  assert.equal((await records(b))[bestKey], '48000')
  assert.equal((await records(a))[settingsKey].fov, 90)
  await open(a, save(46000))
  await click(a, 'takeSettings')
  await click(b, 'backData')
  await b.locator('[data-option=fov]').fill('95')
  await click(a, 'applyData')
  await status(a, 'anderen Fenster')
  assert.equal((await records(b))[bestKey], '48000')
  await click(a, 'takeSettings')
  await click(a, 'applyData')
  await status(a, 'abgeschlossen')
  assert.equal((await records(b))[bestKey], '46000')
  assert.equal((await records(b))[settingsKey].fov, 85)
  await open(a, save(44000, 99))
  await click(a, 'takeSettings')
  // Simulate a quota failure on the second row, after the first put but before commit.
  await a.evaluate((settingsKey) => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (row, key) {
      if (JSON.parse(key)[2] === settingsKey) {
        IDBObjectStore.prototype.put = put
        throw new DOMException('Full', 'QuotaExceededError')
      }
      return put.call(this, row, key)
    }
  }, settingsKey)
  await click(a, 'applyData')
  await status(a, 'Gerätespeicher ist voll')
  assert.equal((await records(b))[bestKey], '46000')
  assert.equal((await records(b))[settingsKey].fov, 85)
  await click(a, 'backData')
  for (const q of ['Sparsam', 'Hoch', 'Ultra']) {
    await click(a, 'quality' + q)
    await a.locator('[data-act=quality' + q + '][aria-pressed=true]').waitFor()
  }
  await click(a, 'close')
  assert.match(await a.locator('[data-act=theme0]').innerText(), /1 von 3/)
  await load(a)
  assert.equal((await records(a))[bestKey], '46000')
  if (process.env.GAME_URL) {
    await a.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 45000 })
    await context.setOffline(true)
  }
  await click(a, 'settings')
  assert.equal(await a.locator('[data-act=qualityUltra]').getAttribute('aria-pressed'), 'true')
  await click(a, 'data')
  const downloading = a.waitForEvent('download')
  await click(a, 'exportData')
  const download = await downloading
  const buffer = await readFile(await download.path())
  assert.equal(JSON.parse(buffer).data.bestTimes[0].timeMs, 46000)
  const fresh = await browser.newContext()
  const c = await page(fresh)
  await load(c)
  await data(c)
  if (process.env.GAME_URL)
    await c.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 45000 })
  await fresh.setOffline(true)
  await open(c, buffer)
  await click(c, 'takeSettings')
  await click(c, 'applyData')
  await status(c, 'abgeschlossen')
  if (!process.env.GAME_URL) await fresh.setOffline(false)
  await load(c)
  assert.deepEqual(await records(c), await records(a))
  assert.deepEqual(errors, [])
  console.log('IndexedDB migration, two tabs, stale preview, quota rollback, cancellation, offline JSON transfer and reload OK')
} finally {
  await browser.close()
  await server?.close()
}
