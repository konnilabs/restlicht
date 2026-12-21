// Exercise two real, separately built workers on one loopback origin.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { observeStorage } from './storage-observer.mjs'

const before = process.argv[2]
assert(before, 'npm run test:upgrade -- <vorheriger-dist-Ordner>')
const read = (dir, file) => readFile(resolve(dir, file), 'utf8')
const oldWorker = await read(before, 'sw.js')
const newWorker = await read('dist', 'sw.js')
assert.notEqual(oldWorker, newWorker, 'Zwei verschiedene Produktionsbuilds werden benötigt.')
const { id, revision } = JSON.parse(await read(before, 'levels/index.json')).levels[0]
const bestKey = 'restlicht:best:campaign:' + id + ':' + revision
const settingsKey = 'restlicht:settings:v1'
const serve = (dir, port) =>
  preview({
    configFile: false,
    publicDir: false,
    build: { outDir: resolve(dir) },
    logLevel: 'error',
    preview: { host: '127.0.0.1', port, strictPort: !!port },
  })
let server
const errors = []
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  server = await serve(before, 0)
  const url = server.resolvedUrls.local[0]
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const first = await context.newPage()
  await first.goto(url)
  await first.waitForSelector('[data-act=theme0]')
  await first.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const oldCache = await first.evaluate(
    async ({ bestKey, settingsKey }) => {
      localStorage.setItem(bestKey, '48000')
      localStorage.setItem(settingsKey, JSON.stringify({ quality: 'Hoch', sound: false, bob: 25 }))
      return caches.keys()
    },
    { bestKey, settingsKey }
  )
  assert.equal(oldCache.length, 1)
  await server.close()
  server = await serve('dist', Number(new URL(url).port))
  const install = context.waitForEvent('serviceworker')
  await first.evaluate(async () => (await navigator.serviceWorker.ready).update().then(() => true))
  const next = await install
  await first.waitForFunction(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed')
  assert.equal(await first.evaluate(async () => (await caches.keys()).length), 2)
  // The new worker waits until the previous build is no longer in use.
  const activation = next.evaluate(async (old) => {
    const limit = performance.now() + 15000
    while (performance.now() < limit) {
      const names = await caches.keys()
      if (names.length === 1 && names[0] !== old && self.registration.active?.state === 'activated') return names
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw Error('Aktivierung fehlgeschlagen ' + JSON.stringify(await caches.keys()))
  }, oldCache[0])
  await first.close()
  await activation
  await context.setOffline(true)
  const second = await context.newPage()
  second.on('pageerror', (e) => errors.push(e.message))
  await second.addInitScript(observeStorage)
  await second.addInitScript(() => {
    window.restlichtFrame = (frame) => {
      window.frameSample = frame
    }
  })
  await second.goto(url)
  await second.waitForSelector('[data-act=theme0]')
  await second.waitForFunction(async () => (await caches.keys()).length === 1)
  const { name, fields } = await second.evaluate(async () => {
    const [name] = await caches.keys()
    const files = await (await caches.open(name)).keys()
    return { name, fields: files.filter((file) => file.url.endsWith('.rlp')).length }
  })
  assert.notEqual(name, oldCache[0])
  assert.equal(fields, 12)
  const data = await second.evaluate(() => window.readStorage())
  assert.equal(data[bestKey], '48000')
  assert.equal(data[settingsKey].bob, 25)
  const click = (action) =>
    second
      .locator('[data-act="' + action + '"]')
      .first()
      .click()
  await click('settings')
  await second.locator('[data-act=qualityHoch][aria-pressed=true]').waitFor()
  await click('qualityUltra')
  await second.locator('[data-act=qualityUltra][aria-pressed=true]').waitFor()
  assert(await second.locator('.sheet.settings').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await click('close')
  await click('theme0')
  await click(id)
  await second.waitForFunction(() => window.frameSample?.stats?.probes && document.querySelector('.run'))
  assert.deepEqual(errors, [])
  console.log(
    'Offline-PWA',
    oldCache[0],
    '→',
    name,
    fields,
    'Lichtdateien, Bestzeit und Optionen übernommen,',
    id,
    'gestartet'
  )
} finally {
  await server?.close()
  await browser.close()
}
