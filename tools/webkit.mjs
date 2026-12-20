import { webkit } from 'playwright'
import assert from 'node:assert/strict'
const b = await webkit.launch()
const mobile = { isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } }
const url = process.env.GAME_URL || 'http://127.0.0.1:8082/'
const errors = []
async function freshPage() {
  const page = await b.newPage(mobile)
  page.setDefaultTimeout(10000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return page
}
const p = await freshPage()
try {
  await p.goto(url)
  await p.waitForSelector('.cards')
  console.log('WebKit', b.version(), await p.evaluate(() => navigator.userAgent))
  await p.tap('[data-act=classics]')
  for (const id of ['level2', 'level1', 'level0']) {
    await p.tap('[data-act=' + id + ']')
    await p.waitForSelector('.run')
    await p.waitForTimeout(600)
    await p.screenshot({ path: 'docs/webkit-' + id + '.jpg' })
    await p.tap('[data-act=crouch]')
    await p.waitForSelector('[data-act=crouch][aria-pressed=true]')
    await p.tap('[data-act=crouch]')
    await p.waitForSelector('[data-act=crouch][aria-pressed=false]')
    await p.tap('[data-act=map]')
    await p.waitForFunction(() => document.querySelector('#floorplan')?.width > 400)
    await p.tap('[data-act=map]')
    await p.tap('[data-act=pause]')
    await p.tap('[data-act=menu]')
    await p.waitForSelector('.cards')
    console.log(id, 'ok')
  }
  await p.waitForFunction(() => !!navigator.serviceWorker?.controller)
  console.log('Service worker', await p.evaluate(() => !!navigator.serviceWorker?.controller))
  // Tunnels started during installation above. Exercise the other two
  // level loads against an empty HTTP cache and a fresh worker as well.
  for (const id of ['level1', 'level0']) {
    const cold = await freshPage()
    try {
      await cold.goto(url)
      await cold.tap('[data-act=classics]')
      await cold.tap('[data-act=' + id + ']')
      await cold.waitForSelector('.run')
      await cold.waitForFunction(() => !!navigator.serviceWorker?.controller)
      console.log(id, 'cold start ok')
    } finally {
      await cold.context().close()
    }
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(e.message, errors, await p.locator('body').innerText())
  process.exitCode = 1
} finally {
  await b.close()
}
