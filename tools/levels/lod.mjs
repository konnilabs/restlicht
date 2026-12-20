// Run from the project root with node tools/levels/lod.mjs. No production
// debug hooks, screenshot service or running game server are required.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 5328, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  const { inventory, resolveAsset } = await server.ssrLoadModule('/tools/levels/assetsInventory.ts')
  const { models, proxies } = inventory()
  const proxy = proxies.find((p) => p.role === 'desk')
  const { campaign } = JSON.parse(readFileSync('public/levels/office-01.json', 'utf8'))
  const { origin, model, lods } = campaign.instances.find((i) => i.role === proxy.role)
  const choice = { origin, model, lods }
  assert.deepEqual(choice, resolveAsset(proxy.role))
  const threshold = 8
  assert.deepEqual(choice, { origin: 'blender', model: 'desk', lods: ['desk'] })
  browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  })
  async function prepare(corrupt) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
    if (corrupt)
      await page.route('**/assets/models/desk.glb', (route) =>
        route.fulfill({ contentType: 'model/gltf-binary', body: Buffer.from('corrupt') })
      )
    await page.goto(server.resolvedUrls.local[0] + 'tools/levels/lod.html')
    await page.waitForFunction(() => !!window.measure)
    return page
  }
  const page = await prepare(false)
  const samples = await page.evaluate(([asset, d]) => window.measure(asset, d), [choice, threshold])
  await page.close()
  assert.equal(samples.length, 6)
  for (const s of samples) {
    assert.equal(s.proxiesDrawn, 0)
    assert.equal(s.residualPixels, 0, 'Restgeometrie trotz ausgeblendeter GLB')
    assert.equal(s.visiblePrimitives, models.desk.materials.length)
    assert.deepEqual(s.materialSlots, models.desk.materials)
    assert.ok(s.changedPixels > 15, 'Keine messbare GLB-Silhouette bei ' + s.distance + ' m')
  }
  const broken = await prepare(true)
  await assert.rejects(
    broken.evaluate(([asset, d]) => window.measure(asset, d), [choice, threshold]),
    /desk\.glb/
  )
  await broken.close()
  const report = {
    browser: browser.version(),
    export: campaign.id,
    role: proxy.role,
    choice,
    digest: models.desk.sha256,
    competingProxy: proxy.former,
    proxyDistance: threshold,
    positiveControl: true,
    corruptGlbRejected: true,
    samples,
  }
  mkdirSync('docs/kampagne', { recursive: true })
  writeFileSync('docs/kampagne/lod.json', JSON.stringify(report, null, 2) + '\n')
  console.table(samples)
} finally {
  await browser?.close()
  await server.close()
}
