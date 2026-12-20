// Dev harness. No writes to campaign exports or to the application bundle.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const { models } = JSON.parse(readFileSync('public/assets/models/manifest.json', 'utf8'))
const server = await createServer({ server: { host: '127.0.0.1', port: 5368, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/mesh-test', route => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }))
  await page.goto(server.resolvedUrls.local[0] + 'mesh-test')
  const runs = await page.evaluate(async () => {
    const { View } = await import('/src/view.ts')
    const { Kit } = await import('/src/kit.ts')
    const { levels, pose } = await import('/src/levels.ts')
    const canvas = document.querySelector('canvas')
    const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const mounts = []
    const resize = new Set()
    const add = window.addEventListener, remove = window.removeEventListener
    window.addEventListener = function (type, listener, options) {
      if (type === 'resize') resize.add(listener)
      add.call(this, type, listener, options)
    }
    window.removeEventListener = function (type, listener, options) {
      if (type === 'resize') resize.delete(listener)
      remove.call(this, type, listener, options)
    }

    for (let n = 0; n < 2; n++) {
      const view = new View(canvas)
      const active = resize.size
      const samples = [], caches = []
      for (const [i, id] of ['chair', 'bench', 'pump'].entries()) {
        const level = levels[i]
        const kit = new Kit(level, [])
        const { x, z } = level.start
        kit.model(id, x, 0, z)
        await kit.finish(view.models)
        const submitted = new Set()
        const meshes = kit.scene.children.filter(node => node.userData.model === id)
        for (const mesh of meshes) {
          if (!mesh.isInstancedMesh || mesh.userData.source !== 'blender') throw Error('Unexpected mesh: ' + id)
          mesh.onBeforeRender = () => { if (mesh.count) submitted.add(mesh.material.name) }
        }
        const options = { quality: 'Hoch', calm: true, fov: 70, bob: 0 }
        view.use(kit, options)
        for (const quality of ['Hoch', 'Sparsam']) {
          view.configure({ ...options, quality })
          read.canvas.width = canvas.width
          read.canvas.height = canvas.height
          for (const distance of [2, 12, 36]) {
            const render = (visible) => {
              for (const mesh of meshes) mesh.visible = visible
              view.render(pose(x, z + distance, 0, -Math.atan(0.95 / distance)), performance.now())
              read.drawImage(canvas, 0, 0)
              return read.getImageData(0, 0, canvas.width, canvas.height).data
            }
            submitted.clear()
            const image = render(true), blank = render(false)
            let pixels = 0
            for (let j = 0; j < image.length; j += 4) {
              if (Math.max(
                Math.abs(image[j] - blank[j]),
                Math.abs(image[j + 1] - blank[j + 1]),
                Math.abs(image[j + 2] - blank[j + 2])
              ) > 5) pixels++
            }
            samples.push({ id, quality, distance, materials: [...submitted].sort(), pixels })
          }
        }
        view.clear()
        caches.push(view.stats().models)
      }
      view.dispose()
      view.dispose()
      mounts.push({ active, detached: resize.size, sameCanvas: document.querySelector('canvas') === canvas, caches, samples })
    }
    return mounts
  })
  assert.deepEqual(errors, [])
  for (const run of runs) {
    assert.equal(run.active, 1)
    assert.equal(run.detached, 0)
    assert.equal(run.sameCanvas, true)
    assert.equal(run.samples.length, 18)
    for (const cache of run.caches) assert.deepEqual(cache, { entries: 0, references: 0, loading: 0 })
    for (const sample of run.samples) {
      assert.deepEqual(sample.materials, models[sample.id].materials)
      assert.ok(sample.pixels > 0, JSON.stringify(sample))
    }
  }
  assert.deepEqual(runs[0], runs[1])
  console.log(JSON.stringify({ browser: browser.version(), mounts: runs.length, ...runs[0] }, null, 2))
} finally {
  await browser?.close()
  await server.close()
}
