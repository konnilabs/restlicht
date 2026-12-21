import type { Runtime } from '@engine/core'
import type { Command, Game } from './sim'

export type Control =
  | 'tour'
  | 'stats'
  | 'lamp'
  | 'beam'
  | 'map'
  | 'pause'
  | 'resume'
  | 'restart'
  | 'menu'
  | 'next'
  | { select: number }
export type GameRuntime = Runtime<'crouch', 'forward' | 'right' | 'turn' | 'crouch', 'lookX' | 'lookY', Control>

export function sample(runtime: GameRuntime, input: Command) {
  runtime.hold('forward', input.forward)
  runtime.hold('right', input.right)
  runtime.hold('turn', input.turn)
  runtime.hold('crouch', Number(!!input.crouch))
  runtime.delta('lookX', input.lookX)
  runtime.delta('lookY', input.lookY)
}

type Controls = {
  game: () => Game | null
  touring: () => boolean
  developer: () => boolean
  runtime: GameRuntime
  sensitivity?: () => number
}
type Contact = { id: number; x: number; y: number }
const moveKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
])
const mapKeys = new Set(['KeyM', 'Digit5', 'Numpad5'])

/** Mount once on the persistent canvas. Call reset() after switching views. */
export function bindInput(canvas: HTMLCanvasElement, controls: Controls) {
  const controller = new AbortController()
  const { signal } = controller
  const held = new Set<string>()
  const pressed = new Set<string>()
  const previousTouchAction = canvas.style.touchAction
  canvas.style.touchAction = 'none'
  let stick: Contact | null = null,
    drag: Contact | null = null
  let stickX = 0,
    stickY = 0,
    dx = 0,
    dy = 0,
    dragged = 0
  let wantsLock = false,
    locked = false,
    lostLockAt = -Infinity
  const playing = () => controls.game()?.mode === 'play'

  function reset() {
    controls.runtime.reset()
    held.clear()
    pressed.clear()
    for (const point of [stick, drag]) {
      if (point && canvas.hasPointerCapture(point.id)) canvas.releasePointerCapture(point.id)
    }
    stick = drag = null
    stickX = stickY = dx = dy = dragged = 0
    wantsLock = locked = false
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }

  function pause() {
    reset()
    if (playing() || controls.game()?.mode === 'map' || controls.touring()) controls.runtime.control('pause')
  }

  window.addEventListener(
    'keydown',
    (e) => {
      const mode = controls.game()?.mode
      if (!mode || mode === 'result' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      if (e.code === 'Escape') {
        e.preventDefault()
        if (e.repeat) return
        if (mode !== 'pause' || controls.touring()) pause()
        // Some browsers deliver both lock loss and the corresponding Escape event.
        else if (performance.now() - lostLockAt > 200) controls.runtime.control('resume')
        return
      }
      if (
        controls.developer() &&
        (mode === 'play' || controls.touring()) &&
        ['KeyK', 'KeyI', 'KeyL', 'KeyF'].includes(e.code)
      ) {
        e.preventDefault()
        if (!e.repeat) {
          if (e.code === 'KeyK') controls.runtime.control('tour')
          else if (e.code === 'KeyL') controls.runtime.control('lamp')
          else if (e.code === 'KeyF') controls.runtime.control('beam')
          else controls.runtime.control('stats')
        }
        return
      }
      if (mode === 'pause') return
      if (mapKeys.has(e.code)) {
        e.preventDefault()
        if (!e.repeat) {
          reset()
          controls.runtime.control('map')
        }
      } else if (moveKeys.has(e.code)) {
        e.preventDefault()
        if (mode === 'play' && !e.repeat) {
          held.add(e.code)
          pressed.add(e.code)
        }
      }
    },
    { signal }
  )
  window.addEventListener(
    'keyup',
    (e) => {
      held.delete(e.code)
    },
    { signal }
  )
  window.addEventListener('blur', pause, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    { signal }
  )

  function lock() {
    if (!playing() || !canvas.requestPointerLock || document.pointerLockElement || wantsLock) return
    wantsLock = true
    try {
      // Older browsers return void. Drag-to-look stays available if capture fails.
      canvas.requestPointerLock()?.catch(() => {
        wantsLock = false
      })
    } catch {
      wantsLock = false
    }
  }

  document.addEventListener(
    'pointerlockerror',
    () => {
      wantsLock = false
    },
    { signal }
  )
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (document.pointerLockElement === canvas) {
        if (!wantsLock || !playing()) reset()
        else locked = true
      } else if (locked) {
        lostLockAt = performance.now()
        pause()
      }
    },
    { signal }
  )

  window.addEventListener(
    'mousemove',
    (e) => {
      if (!locked || !playing()) return
      dx += e.movementX * 0.0024
      dy += e.movementY * 0.0024
    },
    { signal }
  )

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!playing() || e.button !== 0 || locked) return
      const point = { id: e.pointerId, x: e.clientX, y: e.clientY }
      const bounds = canvas.getBoundingClientRect()
      if (e.pointerType === 'touch' && e.clientX < bounds.left + bounds.width / 2) {
        if (stick) return
        stick = point
      } else {
        if (drag) return
        drag = point
        dragged = 0
      }
      canvas.setPointerCapture(point.id)
    },
    { signal }
  )

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!playing() || locked) return
      if (stick?.id === e.pointerId) {
        const x = e.clientX - stick.x,
          y = e.clientY - stick.y
        const distance = Math.hypot(x, y)
        const radius = Math.max(34, Math.min(60, Math.min(canvas.clientWidth, canvas.clientHeight) * 0.125))
        const scale = Math.min(1, Math.max(0, (distance - 4) / (radius - 4))) / Math.max(distance, 1)
        stickX = x * scale
        stickY = y * scale
      } else if (drag?.id === e.pointerId) {
        const scale =
          e.pointerType === 'mouse' ? 0.0038 : Math.PI / Math.min(740, Math.max(320, canvas.clientWidth))
        const x = e.clientX - drag.x,
          y = e.clientY - drag.y
        dx += scale * x
        dy += scale * y
        dragged += Math.hypot(x, y)
        drag.x = e.clientX
        drag.y = e.clientY
      }
    },
    { signal }
  )

  function end(e: PointerEvent) {
    if (stick?.id === e.pointerId) {
      stick = null
      stickX = stickY = 0
    }
    if (drag?.id === e.pointerId) {
      drag = null
      if (e.type === 'pointerup' && e.pointerType === 'mouse' && dragged < 4) lock()
    }
  }
  canvas.addEventListener('pointerup', end, { signal })
  canvas.addEventListener('pointercancel', end, { signal })
  canvas.addEventListener('lostpointercapture', end, { signal })

  const down = (key: string) => Number(held.has(key) || pressed.has(key))
  function read(touchCrouch = false): Command {
    const sensitivity = controls.sensitivity?.() ?? 1
    const command = {
      forward: Math.max(down('KeyW'), down('ArrowUp')) - Math.max(down('KeyS'), down('ArrowDown')) - stickY,
      right: down('KeyD') - down('KeyA') + stickX,
      turn: down('ArrowRight') - down('ArrowLeft'),
      lookX: dx * sensitivity,
      lookY: dy * sensitivity,
      crouch: touchCrouch || !!down('ShiftLeft') || !!down('ShiftRight'),
    }
    dx = dy = 0
    return command
  }

  function dispose() {
    controller.abort()
    reset()
    canvas.style.touchAction = previousTouchAction
  }

  return { read, reset, lock, dispose, consumed: () => pressed.clear() }
}
