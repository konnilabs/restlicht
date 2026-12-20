import { Runtime } from '@engine/core'
import { frames } from '@engine/browser'
import { board } from './board'
import { mountHud } from '@arcade/hud'
import { keys, Round, type Control, type Key, type Point } from './round'
import './style.css'

const rt = new Runtime<Point, Key, never, Control>()
const canvas = document.querySelector('canvas')!
const hud = await mountHud(document.querySelector('#hud')!, c => rt.control(c))
const events = new AbortController()
const { signal } = events
let round = new Round()
let field: ReturnType<typeof board>

rt.add({
  id: 'round',
  control(c) {
    round.target = undefined
    if (c === 'restart') {
      round = new Round()
      rt.reset()
    }
    if (c === 'pause') rt.pause()
    else rt.resume()
  },
  tick({ dt, held, actions }) {
    const x = (held.KeyD || held.ArrowRight || 0) - (held.KeyA || held.ArrowLeft || 0)
    const z = (held.KeyS || held.ArrowDown || 0) - (held.KeyW || held.ArrowUp || 0)
    round.step(dt, field.direction(x, z), actions.at(-1))
  },
})
rt.add({
  id: 'outputs', dependsOn: ['round'],
  start() {
    field = board(canvas)
  },
  render() {
    field.draw(round, rt.paused)
    hud?.set({ points: round.points, paused: rt.paused })
  },
  dispose() {
    field?.dispose()
    hud?.dispose()
  },
})
rt.add({
  id: 'input', dependsOn: ['outputs'],
  start() {
    const keyboard = (e: KeyboardEvent) => {
      if (e.type === 'keydown' && (e.altKey || e.ctrlKey || e.metaKey || e.repeat)) return
      const key = keys.find(k => k === e.code)
      if (key) {
        e.preventDefault()
        rt.hold(key, Number(e.type === 'keydown'))
      } else if (e.type === 'keydown') {
        if (e.code === 'Escape') rt.control(rt.paused ? 'resume' : 'pause')
        if (e.code === 'KeyR') rt.control('restart')
      }
    }
    window.addEventListener('keydown', keyboard, { signal })
    window.addEventListener('keyup', keyboard, { signal })
    canvas.addEventListener('pointerdown', e => {
      if (e.isPrimary && e.button === 0) rt.action(field.point(e))
    }, { signal })
    window.addEventListener('blur', () => rt.control('pause'), { signal })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) rt.control('pause')
    }, { signal })
    window.addEventListener('pagehide', e => {
      if (e.persisted) rt.control('pause')
      else rt.dispose()
    }, { signal })
  },
  dispose: () => events.abort(),
})
rt.add(frames(rt))
rt.start()
