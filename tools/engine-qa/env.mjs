import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { cpus, platform, release, arch } from 'node:os'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Only read an existing production build. The local server never writes to the app or SDK.
export const readJSON = async (path) => JSON.parse(await readFile(path, 'utf8'))
export const reference = 'docs/engine/vergleich/vorher'
export const mode = process.argv[2]
assert.ok(['vorher', 'nachher', 'probe'].includes(mode), 'Erstes Argument vorher, nachher oder probe')
export const dest = process.argv[3] ?? 'docs/engine/vergleich/' + mode
export const dist = resolve(process.argv[4] ?? (mode === 'vorher' ? '.tmp/extract/old/dist' : 'dist'))
export const sel = (act) => '[data-act="' + act + '"]'
export const click = (p, act) => p.locator(sel(act)).first().click()
export const pct = (values, n) => +values.toSorted((a, b) => a - b)[Math.floor(n * values.length)].toFixed(2)
export const desktop = { width: 960, height: 540 }
export const url = {}
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.flac': 'audio/flac',
  '.webmanifest': 'application/manifest+json',
}
export async function run(test) {
  await mkdir(dest, { recursive: true })
  const server = createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1/').pathname
    const path = resolve(dist, pathname === '/' ? 'index.html' : '.' + pathname)
    try {
      assert(path.startsWith(dist + sep))
      const bytes = await readFile(path)
      res.writeHead(200, {
        'Content-Type': mime[extname(path)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  url.base = 'http://127.0.0.1:' + server.address().port + '/'
  let browser
  try {
    browser = await chromium.launch({
      channel: 'chromium',
      args: ['--enable-gpu', ...(platform() === 'darwin' ? ['--use-angle=metal'] : [])],
    })
    await test(browser, {
      browser: 'Chromium ' + browser.version(),
      cpu: cpus()[0]?.model,
      os: [platform(), release(), arch()].join(' '),
      node: process.version,
      dpr: 1,
    })
  } finally {
    server.close()
    await browser?.close()
  }
}
export async function page(browser, options = {}, extra = {}) {
  const p = await browser.newPage({
    viewport: desktop,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    ...options,
  })
  p.setDefaultTimeout(15000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.errors = errors
  await p.addInitScript(({ prefs, save }) => {
    if (!sessionStorage.getItem('prepared')) {
      for (const [key, value] of Object.entries(save ?? {})) localStorage.setItem(key, value)
      localStorage.setItem(
        'restlicht:settings:v1',
        JSON.stringify({ quality: 'Hoch', sound: false, calm: true, developer: false, ...prefs }),
      )
      sessionStorage.setItem('prepared', '1')
    }
    window.restlichtFrame = (sample) => {
      window.last = sample
      return window.plan?.(sample)
    }
  }, extra)
  return p
}
