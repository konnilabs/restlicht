// Dev-only regression for the view through every Office window section.
// Run from the repository root with node tools/levels/windows.mjs.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const output = '.tmp/window-qa'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5379, hmr: false },
  logLevel: 'error',
  plugins: [{
    name: 'office-ray-test',
    resolveId: (id) => id === '/window-rays.js' ? id : null,
    load: (id) => id === '/window-rays.js' ? 'export { Raycaster, Box3, Vector3 } from "three"' : null,
  }],
})
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const errors = [], runs = []
await mkdir(output, { recursive: true })

async function sections() {
  const { clearAt } = await import('/src/sim.ts')
  const { Box3 } = await import('/window-rays.js')
  const { level, scene } = window.v.world
  const solids = [...level.walls, ...level.obstacles]
  const panes = scene.children.filter(m => m.name.startsWith('city-'))
  const bounds = (m) => {
    const b = new Box3().setFromObject(m)
    return { start: b.min.z, end: b.max.z }
  }
  // The classic office has three real panorama planes. A campaign map has
  // a continuous plane but a distinct opening in each exported window wall.
  const ranges = level.campaign
    ? level.walls.filter(w => w.surface === 'window').map(w => ({ start: w.z - w.d / 2, end: w.z + w.d / 2 }))
    : panes.map(bounds)
  ranges.sort((a, b) => a.start - b.start)
  let previous = 0
  for (const { start, end } of ranges) {
    if (Math.abs(previous - start) > .001 || end <= start) throw Error('Lücke in der Glasfront')
    previous = end
  }
  if (Math.abs(previous - level.depth) > .001) throw Error('Unvollständige Glasfront')
  const pitch = level.campaign ? 1.5 : 1.56
  return ranges.map(({ start, end }, i) => {
    const pane = panes.find(m => bounds(m).start <= start + .001 && bounds(m).end >= end - .001)
    if (!pane || !pane.material.uniforms.panorama.value.image.naturalWidth) throw Error('Fehlendes Panorama')
    const candidates = []
    for (let z = pitch / 2; z < end - .25; z += pitch)
      if (z > start + .25 && clearAt(solids, .5, z)) candidates.push(z)
    const score = z => Math.abs(z - (start + end) / 2)
    const z = candidates.sort((a, b) => score(a) - score(b))[0]
    if (z === undefined) throw Error('Kein freier Blickplatz an Fenster ' + i)
    return { i, start, end, pane: pane.name, z }
  })
}

async function sample({ section, quality, crouch, down }) {
  const { Raycaster, Vector3 } = await import('/window-rays.js')
  const { eyeHeight } = await import('/src/sim.ts')
  const v = window.v, scene = v.world.scene
  const required = (ok, message) => { if (!ok) throw Error(section.pane + ' / ' + section.i + ' / ' + message) }
  const p = { x: .5, z: section.z, yaw: Math.PI / 2, pitch: down ? -.64 : 0, crouch }
  const frame = v.stats().frame
  window.preview([p.x, p.z, p.yaw, p.pitch, 70, quality, 0, crouch])
  while (v.stats().frame < frame + 3) await new Promise(resolve => requestAnimationFrame(resolve))
  const camera = v.camera, eye = camera.position.clone()
  required(eye.distanceTo(new Vector3(p.x, eyeHeight(crouch), p.z)) < 1e-5 && v.stats().quality === quality,
    'Kamera nicht am Prüfpunkt')
  const pane = scene.getObjectByName(section.pane), roof = scene.getObjectByName('service-roof')
  required(roof?.isMesh && roof.visible && roof.material.map?.image && roof.position.y < 0, 'Vordach fehlt')
  const ray = new Raycaster(eye, camera.getWorldDirection(new Vector3()))
  const visible = []
  scene.traverseVisible(m => {
    if (m.isMesh && m.material.visible && !m.material.transparent && (!m.isInstancedMesh || m.count)) visible.push(m)
  })
  const hits = ray.intersectObjects(visible, false)
  required(hits[0]?.object === pane, 'Sichtachse vor dem Glas versperrt')
  const ground = hits.find(h => h.object === roof)
  required(down ? ground && ground.distance > hits[0].distance : !ground, 'Vordach außerhalb der Sichtachse')

  // Reproduce the cylinder intersection in city.ts using the live uniforms.
  // At v=.07 the skyline texture is fully visible. The roof must still
  // cover this ray, so its edge never exposes the solid fill below the city.
  const { origin, radius, horizon } = pane.material.uniforms
  const local = eye.clone().sub(origin.value), R = radius.value
  let overlap = 0
  for (const angle of [-1.12, -.65, 0, .65, 1.12]) {
    const dx = -Math.cos(angle), dz = Math.sin(angle)
    const b = dx * local.x + dz * local.z
    const t = Math.sqrt(b * b + R * R - local.x ** 2 - local.z ** 2) - b
    const slope = ((.07 - horizon.value) * R / 1.15 - local.y) / t
    ray.set(eye, new Vector3(dx, slope, dz).normalize())
    const glass = ray.intersectObject(pane, false)[0]
    const hit = ray.intersectObject(roof, false)[0]
    required(glass && hit && hit.distance > glass.distance, 'Lücke zum Panorama bei Winkel ' + angle)
    overlap++
  }

  // Raycasting alone misses a broken depth test, shader or visibility flag.
  // Compare rendered frames with and without the real roof, then restore it.
  let changed = 0
  if (down) {
    const canvas = v.renderer.domElement
    const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    read.canvas.width = 256
    read.canvas.height = 144
    const pixels = () => {
      v.render(p, performance.now())
      read.drawImage(canvas, 0, 0, 256, 144)
      return read.getImageData(0, 0, 256, 144).data
    }
    const before = pixels()
    roof.visible = false
    const hidden = pixels()
    roof.visible = true
    v.render(p, performance.now())
    for (let i = 0; i < before.length; i += 4)
      if (Math.abs(before[i] - hidden[i]) + Math.abs(before[i + 1] - hidden[i + 1]) +
          Math.abs(before[i + 2] - hidden[i + 2]) > 12) changed++
    required(changed > 500, 'Vordach im Bild nicht nachweisbar')
  }
  const gl = v.renderer.getContext()
  required(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, 'WebGL-Fehler')
  return { section, quality, crouch, down, eye: eye.toArray(), overlap, roofAt: ground?.point.toArray(), changed }
}

async function sheet(name, images) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 100 } })
  await page.setContent('<style>body{display:grid;grid-template-columns:repeat(4,1fr);margin:0;gap:4px;' +
    'background:#11171c;color:#ffca66;text-align:center;font:13px Menlo}img{display:block;width:100%;margin-bottom:4px}' +
    'div{padding-bottom:4px}</style>' +
    images.map(({ data, title }) => '<div><img src="data:image/jpeg;base64,' + data + '">' + title + '</div>').join(''))
  await page.evaluate(() => Promise.all(Array.from(document.images, i => i.decode())))
  await page.screenshot({ path: output + '/' + name + '.jpg', fullPage: true, quality: 92 })
  await page.close()
}

try {
  await server.listen()
  const index = JSON.parse(await readFile('public/levels/index.json', 'utf8'))
  const maps = ['office', ...index.levels.filter(e => e.theme === 'office').map(e => e.id)]
  assert.ok(maps.length >= 4)
  for (const id of maps) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 576 }, serviceWorkers: 'block' })
    page.on('pageerror', e => errors.push(id + ' ' + e.message))
    page.on('console', m => {
      if (m.type() === 'error' || /shader error|validate_status false|gl_invalid/i.test(m.text()))
        errors.push(id + ' ' + m.text().slice(0, 1000))
    })
    await page.goto(server.resolvedUrls.local[0] + 'tools/scene.html?' + id)
    await page.waitForFunction(() => window.v?.stats().frame >= 3)
    const ranges = await page.evaluate(sections)
    for (const quality of ['Hoch', 'Sparsam']) {
      const images = []
      for (const section of ranges) for (const crouch of [0, 1]) for (const down of [false, true]) {
        const name = [id, quality, section.i + 1, crouch ? 'geduckt' : 'stehend', down ? 'Dach' : 'Stadt'].join('-')
        const result = await page.evaluate(sample, { section, quality, crouch, down })
        runs.push({ id, ...result })
        const data = (await page.screenshot({ path: output + '/' + name + '.jpg', quality: 91 })).toString('base64')
        images.push({ data, title: name })
      }
      console.log(id, quality, ranges.length, 'Fensterabschnitte,', images.length, 'Ansichten')
      await sheet(id + '-' + quality, images)
    }
    await page.close()
  }
  await writeFile(output + '/report.json', JSON.stringify({ browser: browser.version(), runs, errors }, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
