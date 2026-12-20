import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { click, dest, mode, page, readJSON, reference, run, url } from './env.mjs'

// A real mouse press gives the canvas pointer capture. Dispatch exactly the
// same four movements either in one task or across four separate frame groups.
const dir = dest + '/drag'
await mkdir(dest, { recursive: true })
await mkdir(dir)
const samples = []
await run(async (browser) => {
  const p = await page(browser, {}, { prefs: { quality: 'Sparsam', sensitivity: 1.5 } })
  await p.goto(url.base)
  await click(p, 'theme0')
  await click(p, 'office-01')
  for (const grouped of [true, false]) {
    if (!grouped) {
      await click(p, 'pause')
      await click(p, 'retry')
    }
    await p.waitForSelector('.run')
    await p.waitForFunction(() => window.last?.id === 'office-01')
    await p.mouse.move(380, 310)
    await p.mouse.down()
    const sample = await p.evaluate(async (grouped) => {
      const canvas = document.querySelector('#world')
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
      const settle = async () => {
        for (let i = 0; i < 5; i++) await frame()
      }
      await settle()
      const start = window.last.pose
      for (let i = 1; i <= 4; i++) {
        canvas.dispatchEvent(
          new PointerEvent('pointermove', {
            pointerType: 'mouse',
            pointerId: 1,
            clientX: 380 + 10 * i,
            clientY: 310 + 3 * i,
            buttons: 1,
          }),
        )
        if (!grouped) await settle()
      }
      await settle()
      return { grouped, start, end: window.last.pose }
    }, grouped)
    await p.mouse.up()
    let pitch = sample.start.pitch,
      yaw = sample.start.yaw
    const steps = grouped ? 1 : 4
    for (let i = 0; i < steps; i++) {
      pitch -= (12 / steps) * 0.0038 * 1.5
      yaw -= (40 / steps) * 0.0038 * 1.5
    }
    console.log(sample)
    assert.deepEqual(sample.end, { ...sample.start, pitch, yaw })
    samples.push(sample)
  }
  assert.deepEqual(p.errors, [])
  await p.close()
})
await writeFile(dir + '/data.json', JSON.stringify(samples, null, 2) + '\n', { flag: 'wx' })
if (mode !== 'vorher') assert.deepEqual(samples, await readJSON(reference + '/drag/data.json'))
