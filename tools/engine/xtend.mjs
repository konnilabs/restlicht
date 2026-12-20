import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
const browser = await chromium.launch({ channel: 'chromium' })
try {
  await server.listen()
  const p = await browser.newPage()
  const loaded = [],
    errors = []
  p.on('response', (r) => {
    if (r.url().includes('/.sdk/')) loaded.push(new URL(r.url()).pathname)
  })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/adapter.html', (r) => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await p.goto(server.resolvedUrls.local[0] + 'adapter.html')
  const result = await p.evaluate(async () => {
    const { mount, readyXTend } = await import('/engine/xtend/index.ts')
    await readyXTend()
    let actions = 0,
      renders = 0
    const root = document.querySelector('main')
    const wait = async () => {
      for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(r))
    }
    const log = []
    for (let i = 0; i < 3; i++) {
      const state = { score: 81, other: { same: true } }
      const ui = mount(
        root,
        state,
        (s) => {
          renders++
          return {
            type: 'element',
            tag: 'button',
            attributes: { 'data-act': 'hit' },
            children: [{ type: 'text', text: String(s.score) }],
          }
        },
        { name: 'score' }
      )
      ui.listen((a) => {
        if (a === 'hit') actions++
      })
      await wait()
      const initial = root.textContent
      ui.set({ score: Math.round(81.4) })
      ui.set({ score: Math.round(81.3), other: { same: true } })
      await wait()
      const unchanged = ui.stats()
      root.firstChild.click()
      ui.set({ score: 82 })
      ui.set({ other: { same: false } })
      if (ui.get().score !== 82 || ui.get().other.same) throw Error('Lost synchronous update')
      await wait()
      const changed = root.textContent
      ui.dispose()
      ui.dispose()
      ui.set({ score: 0 })
      await wait()
      log.push([initial, unchanged, changed, ui.stats(), root.textContent])
    }
    return { log, renders, actions }
  })
  assert.deepEqual(errors, [])
  assert.equal(result.renders, 6)
  assert.equal(result.actions, 3)
  for (const entry of result.log)
    assert.deepEqual(entry, [
      '81',
      { subscriptions: 1, publications: 0 },
      '82',
      { subscriptions: 0, publications: 2 },
      '',
    ])
  for (const suffix of ['xtend.js', 'xtend-registry.mjs', 'rmt-kernel/dist/scheduler.js'])
    assert.ok(
      loaded.some((v) => v.endsWith('/.sdk/xtend/' + suffix)),
      suffix
    )
  console.log(JSON.stringify({ result, loaded }, null, 2))
} finally {
  await browser.close()
  await server.close()
}
