// Dev-only. Run from the project root. Optional positional filters, for example
// node tools/levels/portal.mjs office airport-02 tunnels-03 --hd
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const output = '.tmp/portal-qa'
const hd = process.argv.includes('--hd')
const requested = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const server = await createServer({
  server: { host: '127.0.0.1', port: 5389, hmr: false },
  logLevel: 'error',
  plugins: [{
    name: 'portal-ray-test',
    resolveId: (id) => id === '/portal-rays.js' ? id : null,
    load: (id) => id === '/portal-rays.js' ? 'export { Raycaster, Box3, Vector3 } from "three"' : null,
  }],
})
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const errors = [], report = []
await mkdir(output, { recursive: true })

// This is an isolated, local approach test. Start in the final aisle, then
// use only ordinary movement and the game's own contacts and finish trigger.
async function approach() {
  const { Game, IDLE, clearAt, eyeHeight, RADIUS, EXIT_HALF_WIDTH } = await import('/src/sim.ts')
  const { level } = window.v.world
  const { exit, campaign, walls, obstacles } = level
  const solids = [...walls, ...obstacles]
  const half = campaign ? campaign.trigger.w / 2 : EXIT_HALF_WIDTH
  const edge = half - RADIUS - .0001
  const crossings = []
  for (const crouch of [false, true]) {
    for (const dx of [-edge, 0, edge, -half - .09, half + .09]) {
      const start = { ...exit, x: exit.x + dx, z: exit.z + 1.12 }
      if (!clearAt(solids, start.x, start.z)) {
        // The narrow classic tunnel has continuous side walls ahead of both jambs.
        if (Math.abs(dx) < half || clearAt(solids, start.x, exit.z)) throw Error('Start im Hindernis ' + dx)
        crossings.push({ dx, crouch, mode: 'side-wall' })
        continue
      }
      let ms = 0
      const game = new Game({ ...level, start }, null, () => ms)
      while (game.mode === 'play' && ms < 1500)
        game.step({ ...IDLE, forward: 1, crouch }, ms += 10)
      if ((game.mode === 'result') !== (Math.abs(dx) < half) || game.pose.crouch !== Number(crouch))
        throw Error('Falscher Durchtritt ' + JSON.stringify({ start, crouch, end: game.pose, mode: game.mode }))
      crossings.push({ dx, crouch, mode: game.mode, z: game.pose.z })
    }
  }
  function pose(name, dx, dz, target, fov, crouch = 0, quality = 'Hoch', aim = 0) {
    const x = exit.x + dx, z = exit.z + dz
    if (!clearAt(solids, x, z)) throw Error(name + ' nicht begehbar')
    const yaw = Math.atan2(dx - aim, dz)
    const pitch = Math.atan2(target - eyeHeight(crouch), Math.hypot(dx - aim, dz))
    return { name, args: [x, z, yaw, pitch, fov, quality, 0, crouch] }
  }
  function flank(side) {
    const dx = [2.4, 2, 1.7, 1.3, 1.1, .9].map(v => side * v)
      .find(x => {
        // A collision-free point could still be outside the building or
        // hidden behind the return wall at the end of the classic tunnel.
        for (let i = 1; i <= 30; i++) {
          if (!clearAt(solids, exit.x + x * i / 30, exit.z + 1.86)) return false
        }
        return true
      })
    return pose(side < 0 ? 'links' : 'rechts', dx, 1.86, 1.38, 80, 0, 'Hoch', side * .4)
  }
  return {
    crossings,
    poses: [
      pose('frontal', 0, 2.7, 1.36, 65), flank(-1), flank(1),
      pose('geduckt', .3, 1.8, 1.38, 88, 1),
      pose('schrift', 0, 1.36, 2.56, 36),
      pose('sparsam', 0, 2.7, 1.36, 65, 0, 'Sparsam'),
      pose('rand-links', -edge, .006, 1.62, 110, 0, 'Hoch', -edge),
      pose('rand-rechts', edge, .006, 1.02, 110, 1, 'Sparsam', edge),
    ],
  }
}

// Intersect the live transformed, visible mesh instances. Read the actual
// label plane and the space to its backing to catch coplanar lettering.
async function dimensions() {
  const { Raycaster, Box3, Vector3 } = await import('/portal-rays.js')
  const { scene, level } = window.v.world, { exit } = level
  const portal = [], labels = [], meshes = []
  scene.traverseVisible((m) => {
    if (!m.isMesh || !m.material.visible || (m.isInstancedMesh && !m.count)) return
    if (m.userData.model === 'exit' && m.userData.source === 'blender') portal.push(m)
    if (m.material.map && Math.abs(m.position.x - exit.x) < .02 &&
        m.position.y > 2.2 && Math.abs(m.position.z - exit.z) < .24) labels.push(m)
    meshes.push(m)
  })
  const bounds = new Box3()
  for (const m of portal) bounds.union(new Box3().setFromObject(m))
  const span = bounds.getSize(new Vector3()).toArray()
  const ray = new Raycaster()
  function hit(x, y, z, dx, dy, dz, targets = portal) {
    ray.set(new Vector3(exit.x + x, y, exit.z + z), new Vector3(dx, dy, dz).normalize())
    return ray.intersectObjects(targets, false)
  }
  const ceiling = [], widths = []
  for (const z of [.01, .08]) {
    for (const x of [-1.19, -.909, 0, .909, 1.19]) {
      const h = hit(x, .12, z, 0, 1, 0, meshes)[0]?.point.y
      ceiling.push({ x, z, h })
    }
    for (const y of [1.02, 1.62]) for (const side of [-1, 1]) {
      const d = hit(0, y, z, side, 0, 0, meshes)[0]?.distance
      widths.push({ z, side, y, d })
    }
  }
  const label = labels[0]
  const sign = []
  if (label) {
    const width = label.geometry.parameters.width
    for (const offset of [-.4, 0, .4]) {
      const points = hit(offset * width, label.position.y, .35, 0, 0, -1, meshes)
      sign.push({
        first: points[0]?.object === label,
        gap: label.position.z - (points.find(p => p.object !== label)?.point.z ?? NaN),
      })
    }
  }
  // The maximum legal head sway is 38 mm horizontally and 52 mm vertically.
  // Keep the entire near plane clear even at maximum FOV and bob strength.
  const camera = window.v.camera
  const half = Math.tan(110 * Math.PI / 360) * camera.near
  const radius = Math.hypot(half, half * camera.aspect, camera.near)
  let distance = Infinity
  for (const x of [-.9099, .9099]) for (const h of [1.02, 1.62]) {
    for (const dx of [-.038, .038]) for (const dy of [-.052, .052]) {
      for (const v of [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, -1], [1, 0, -1], [-1, 0, -1]]) {
        const d = hit(x + dx, h + dy, -.038, ...v, meshes)[0]?.distance
        if (d !== undefined) distance = Math.min(d, distance)
      }
    }
  }
  return { span, ceiling, widths, labels: labels.length, sign, distance, radius, slots: portal.map(m => m.material.name) }
}

async function settle(args) {
  const v = window.v
  const before = v.stats().frame
  window.preview(args)
  // Updating the pose and rendering the frame are distinct RAF callbacks.
  const p = v.camera.position
  const offset = () => Math.hypot(args[0] - p.x, args[1] - p.z, 1.62 - args[7] * .6 - p.y)
  while (v.stats().frame < before + 4 || (offset() > 1e-4 && v.stats().frame < before + 120))
    await new Promise(resolve => requestAnimationFrame(resolve))
  const stats = v.stats()
  if (offset() > 1e-4 || stats.quality !== args[5] || !stats.calls) throw Error('Kamera noch nicht am Prüfpunkt')
  const gl = v.renderer.getContext()
  if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Fehler im WebGL-Kontext')
  return { width: stats.width, height: stats.height, calls: stats.calls, frame: stats.frame }
}

// Drive a final straight stride with the actual view integrator. Synchronize
// the last footfall with the outermost lateral movement, then read the frame
// before the dev-only scene loop renders the stationary pose again.
async function stepAtEdge(args) {
  const { GAIT_RADIANS_PER_METRE } = await import('/src/gait.ts')
  const [x, z, yaw, pitch, fov, quality, , crouch] = args
  const v = window.v
  const side = Math.sign(x - v.world.level.exit.x)
  v.configure({ quality, fov, calm: true, bob: 100, sensitivity: 1, sound: false })
  const cycle = Math.PI * 2, peak = side < 0 ? 1.5 * Math.PI : .5 * Math.PI
  let distance = ((peak - (v.gait.phase % cycle) + cycle) % cycle) / GAIT_RADIANS_PER_METRE
  if (distance < .85) distance += cycle / GAIT_RADIANS_PER_METRE
  const speed = 3.1 * (1 - .5 * crouch)
  const steps = Math.ceil(distance / (.078 * speed))
  const dt = distance / steps / speed * 1000
  const start = performance.now()
  for (let i = 0; i <= steps; i++) {
    v.render({ x, z: z + distance * (1 - i / steps), yaw, pitch, crouch }, start + i * dt)
  }
  const sway = side * (v.camera.position.x - x)
  if (sway < .036 * (1 - .5 * crouch) * Math.min(1, speed / 2.5))
    throw Error('Seitliche Bewegung nicht erreicht ' + JSON.stringify({ sway, side, crouch, distance }))
  return { sway, data: document.querySelector('canvas').toDataURL('image/jpeg', .94).split(',')[1] }
}

async function sheet(name, files, columns = 2) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 100 } })
  await p.setContent('<style>body{display:grid;grid-template-columns:repeat(' + columns +
    ',1fr);margin:0;gap:4px;background:#11171c;color:#ffca66;text-align:center;font:14px Menlo}' +
    'img{display:block;width:100%;margin-bottom:5px}div{padding-bottom:5px}</style>' +
    files.map(({ data, title }) => '<div><img src="data:image/jpeg;base64,' + data + '">' + title + '</div>').join(''))
  await p.evaluate(() => Promise.all(Array.from(document.images, i => i.decode())))
  await p.screenshot({ path: output + '/' + name + '.jpg', fullPage: true, quality: 93 })
  await p.close()
}

try {
  await server.listen()
  const index = JSON.parse(await readFile('public/levels/index.json', 'utf8'))
  const ids = ['office', 'airport', 'tunnels', ...index.levels.map(e => e.id)]
  const gallery = []
  assert.ok(requested.every(id => ids.includes(id)))
  for (const id of requested.length ? requested : ids) {
    const page = await browser.newPage({ viewport: hd ? { width: 1920, height: 1080 } : { width: 1024, height: 576 } })
    page.on('pageerror', e => errors.push(id + ' ' + e.message))
    page.on('console', m => {
      if (m.type() === 'error' || /shader error|validate_status false|gl_invalid/i.test(m.text()))
        errors.push(id + ' ' + m.text().slice(0, 1000))
    })
    await page.goto(server.resolvedUrls.local[0] + 'tools/scene.html?' + id)
    await page.waitForFunction(() => window.v?.stats().frame >= 3)
    const { crossings, poses } = await page.evaluate(approach)
    const files = []
    let geometry
    for (const pose of poses) {
      pose.render = await page.evaluate(settle, pose.args)
      if (!geometry) geometry = await page.evaluate(dimensions)
      const path = output + '/' + id + '-' + pose.name + '.jpg'
      let data
      if (pose.name.startsWith('rand-')) {
        const step = await page.evaluate(stepAtEdge, pose.args)
        pose.render.sway = step.sway
        data = step.data
        await writeFile(path, Buffer.from(data, 'base64'))
      } else data = (await page.screenshot({ path, quality: 94 })).toString('base64')
      const image = { data, title: id + ' / ' + pose.name }
      files.push(image)
      if (pose.name === 'frontal') gallery.push(image)
    }
    await page.close()
    await sheet(id, files)
    report.push({ id, crossings, poses, geometry })
    const check = (ok, text) => { if (!ok) errors.push(id + ' / ' + text) }
    check(geometry.span.every((v, i) => Math.abs(v - [2.8, 2.74, .4][i]) < .001), 'Modellmaße')
    check(geometry.ceiling.every(({ h }) => h > 1.8 && h < 2.75), 'Kopffreiheit')
    check(geometry.widths.every(({ d }) => d >= 1.209 && d <= 1.24), 'Öffnungsbreite')
    check(geometry.labels === 1 && geometry.sign.every(s => s.first && s.gap > .0005), 'Schriftfläche')
    check(Number.isFinite(geometry.distance) && geometry.distance > geometry.radius, 'Nahgrenze und Schrittbewegung')
    console.log(id, 'Durchtritte', crossings.filter(c => c.mode === 'result').length, 'Ansichten', files.length)
  }
  await sheet('uebersicht', gallery, 3)
  await writeFile(output + '/report.json', JSON.stringify({ browser: browser.version(), report, errors }, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
