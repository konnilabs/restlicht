import { writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { readJSON, reference, mode, dest, click, url, run, page } from './env.mjs'

// A real production page and regular DOM key events. Only the time handed to
// browser callbacks is controlled. No game state, camera or score is set.
const dir = dest + '/motion'
await mkdir(dest, { recursive: true })
await mkdir(dir)
const plan = [
  ['KeyW', 98],
  ['', 34],
  ['KeyS', 98],
  ['', 34], // across the door and back
  ['KeyD', 57],
  ['KeyW', 28],
  ['', 36], // desk, slide towards chair
  ['KeyA', 28],
  ['', 34],
  ['ArrowRight', 22],
  ['ArrowLeft', 14],
  ['ShiftLeft ArrowDown', 28],
  ['', 34],
  ['ArrowDown', 12],
  ['ArrowDown', 1, 500],
  ['', 34], // long frame
]
const data = { id: 'office-01', plan, hz: 60, runs: [] }
const marker = plan.findIndex(([, , stall]) => stall)
async function trace(browser) {
  const p = await page(browser, { viewport: { width: 640, height: 360 } }, { prefs: { quality: 'Sparsam' } })
  await p.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window)
    const realNow = performance.now.bind(performance)
    const queued = new Map()
    let now = 0,
      id = 0,
      held = false
    const registrations = new Map()
    performance.now = () => (held ? now : realNow())
    const cancel = window.cancelAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => {
      const key = ++id
      if (held) queued.set(key, fn)
      else
        registrations.set(
          key,
          native((t) => {
            registrations.delete(key)
            if (held) queued.set(key, fn)
            else fn(t)
          }),
        )
      return key
    }
    window.cancelAnimationFrame = (key) => {
      if (registrations.has(key)) cancel(registrations.get(key))
      registrations.delete(key)
      queued.delete(key)
    }
    window.trace = async ({ plan, hz }) => {
      const out = []
      const heldKeys = new Set()
      function keys(value) {
        const next = new Set(value.split(' ').filter(Boolean))
        for (const code of heldKeys)
          if (!next.has(code)) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code }))
            heldKeys.delete(code)
          }
        for (const code of next)
          if (!heldKeys.has(code)) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code }))
            heldKeys.add(code)
          }
      }
      function fire(delta) {
        now += delta
        const work = Array.from(queued.values())
        queued.clear()
        for (const callback of work) callback(now)
        const { id, pose, stats } = window.last
        if (id !== 'office-01') throw Error('wrong scene')
        return { ...pose, eye: stats.eyeHeight }
      }
      now = Math.ceil(realNow() / 1000) * 1000
      held = true
      await new Promise((resolve) => native(() => native(resolve)))
      for (let k = 0; k < 8; k++) fire(1000 / hz)
      for (const [keysHeld, n, delta = 1000 / hz] of plan) {
        keys(keysHeld)
        const phase = []
        for (let i = 0; i < n; i++) {
          const sample = fire(delta)
          if (i === 0 || i === 4 || i === 10 || i === 15 || i === n - 1) phase.push({ i, ...sample })
        }
        out.push(phase)
      }
      return out
    }
  })
  await p.goto(url.base)
  await click(p, 'theme0')
  await click(p, 'office-01')
  await p.waitForSelector('.run')
  await p.waitForFunction(() => window.last?.stats.frame > 10)
  const phases = await p.evaluate((input) => window.trace(input), { plan, hz: data.hz })
  assert.deepEqual(p.errors, [])
  await p.close()
  assert(phases[1].at(-1).z < 37.4, 'Türrahmen nicht passiert')
  assert(phases[4].at(-1).x < 13.45, 'Schreibtisch überlaufen')
  assert(phases[11].at(-1).crouch === 1)
  assert(phases[12].at(-1).crouch === 0)
  return phases
}
function compare(a, b) {
  const error = { distance: 0, turn: 0, stance: 0, eye: 0 }
  for (let i = 0; i < marker; i++)
    for (const [k, p] of a[i].entries()) {
      const q = b[i][k]
      error.distance = Math.max(error.distance, Math.hypot(p.x - q.x, p.z - q.z))
      error.turn = Math.max(error.turn, Math.abs(p.yaw - q.yaw), Math.abs(p.pitch - q.pitch))
      error.stance = Math.max(error.stance, Math.abs(p.crouch - q.crouch))
      error.eye = Math.max(error.eye, Math.abs(p.eye - q.eye))
    }
  return error
}
function stall(phases) {
  const p = phases[marker][0],
    q = phases[marker + 1][0]
  return Math.hypot(p.x - q.x, p.z - q.z)
}
await run(async (browser, system) => {
  data.system = system
  for (let i = 0; i < 2; i++) data.runs.push(await trace(browser))
})
data.repeat = compare(...data.runs)
data.stall = data.runs.map(stall)
if (mode !== 'vorher') {
  const prior = await readJSON(reference + '/motion/data.json')
  assert.deepEqual(plan, prior.plan)
  data.budget = {
    distance: prior.repeat.distance + 3.1 / 60,
    turn: prior.repeat.turn + 2.25 / 60 + 1e-10,
    stance: prior.repeat.stance + 1.5 / (60 * 0.23),
    eye: prior.repeat.eye + (0.6 * 1.5) / (60 * 0.23),
  }
  data.delta = data.runs.map((r) => compare(r, prior.runs[0]))
}
await writeFile(dir + '/data.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
console.log({ repeat: data.repeat, stall: data.stall, delta: data.delta, budget: data.budget })
if (data.delta) {
  for (const error of data.delta)
    for (const key of Object.keys(error))
      assert(error[key] <= data.budget[key], key + ' outside 1 tick + measured spread')
  for (const s of data.stall) assert(s <= (3.1 * 5) / 60 + 1e-9, 'excessive catch-up')
}
