import { Runtime, type Tick, type Frame } from '@engine/core'
import { frames } from '@engine/browser'
import { readyXTend } from '@engine/xtend'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import { loadLightingBake } from './lightingBake'
import { View } from './view'
import { CameraTour } from './tour'
import { Monitor } from './monitor'
import { buildOffice } from './office'
import { buildAirport } from './airport'
import { buildTunnels } from './tunnels'
import { levels } from './levels'
import { CatalogError, loadCatalog, loadSelected } from './catalog'
import { renderCampaign } from './renderCampaign'
import { Game, type Command } from './sim'
import { bindInput, sample, type GameRuntime, type Control } from './input'
import { Soundscape } from './audio'
import { createUI } from './ui'
import { defaults, display, type Slider } from './options'
import { Progress } from './storage'
import { transferActions } from './storageUI'
import type { Options, Pose } from './types'

const runtime: GameRuntime = new Runtime()
const host = frames(runtime)
const metrics = () => ({ ...ui.stats(), frames: host.active })
const lifetime = new AbortController()
const listeners = { signal: lifetime.signal }
const root = document.querySelector<HTMLElement>('#ui')!
const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const progress = new Progress()
const [options] = await Promise.all([progress.initialize(), progress.levels(levels)])
const sound = new Soundscape()
const monitor = new Monitor()
let tour: CameraTour | null = null
let lastTourFrame = 0
let game: Game | null = null,
  view: View | undefined
let loading: AbortController | null = null
// Unlike held keys, the touch toggle belongs to a run and survives opening the map or pausing.
let touchCrouch = false
let lastClock = 0,
  lastPreview = -1
await readyXTend()
let ui: ReturnType<typeof createUI>
const screen = () => ui.get().screen
async function catalog() {
  const controller = new AbortController()
  const abort = () => controller.abort()
  lifetime.signal.addEventListener('abort', abort, { once: true })
  const timeout = window.setTimeout(() => controller.abort(), 10000)
  try {
    const entries = await loadCatalog(controller.signal)
    if (!lifetime.signal.aborted) await progress.levels(entries)
    if (!lifetime.signal.aborted) {
      ui.catalog(entries)
      ui.set({ storageWarning: progress.warning })
    }
  } catch (error) {
    if (!lifetime.signal.aborted) ui.set({ catalogError: (error as Error).message })
  } finally {
    lifetime.signal.removeEventListener('abort', abort)
    window.clearTimeout(timeout)
  }
}
let input: ReturnType<typeof bindInput>
function connect() {
  void catalog()
  input = bindInput(canvas, {
    game: () => game,
    touring: () => !!tour,
    developer: () => options.developer,
    runtime,
    sensitivity: () => options.sensitivity,
  })
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .catch((error) => console.warn('Offline-Modus nicht verfügbar', error))
}
function control(command: Control) {
  if (typeof command === 'object') return void start(command.select)
  const handlers = {
    stats: toggleStats,
    lamp: () => { if (options.developer) view?.world?.togglePanel() },
    beam: () => { if (options.developer && view?.world) view.world.beam = !view.world.beam },
    tour: toggleTour,
    map: toggleMap,
    pause,
    resume,
    restart: () => void start(ui.get().index),
    next: () => void start(ui.get().index + 1),
    menu: () => {
      reset()
      ui.menu()
    },
  }
  handlers[command]()
}
function toggleStats() {
  if (!options.developer || !game || (!tour && game.mode !== 'play')) return
  monitor.reset()
  ui.set({ stats: !ui.get().stats, tourHint: false })
  if (!tour) ui.game(game)
}

function toggleTour() {
  if (!options.developer || !game || !view || (!tour && game.mode !== 'play')) return
  input.reset()
  view.resetGait()
  monitor.reset()
  if (tour) {
    tour = null
    runtime.resume()
    game.resume()
    ui.game(game)
  } else {
    // The run keeps its pose, map counter and elapsed time. Only the detached
    // camera moves, so crossing a finish plane cannot submit a time.
    runtime.pause()
    game.pause()
    tour = new CameraTour(game.level, game.pose)
    lastTourFrame = performance.now()
    ui.set({ screen: 'tour', tourHint: true })
  }
}

function toggleMap() {
  if (!game || tour) return
  monitor.reset()
  game.toggleMap()
  input.reset()
  ui.game(game)
}
function pause() {
  // Native file pickers can transiently steal focus while already paused.
  if (game?.mode === 'pause' && screen() === 'settings') return
  if (!game || game.mode === 'result') return
  if (tour) {
    tour = null
    view?.resetGait()
    resized = true
  }
  monitor.reset()
  runtime.pause()
  game.pause()
  input.reset()
  sound.silence()
  ui.game(game)
}
function resume() {
  if (game?.mode !== 'pause' || screen() !== 'pause') return
  input.reset()
  view?.resetGait()
  runtime.resume()
  game.resume()
  if (options.sound) sound.enable(game.level)
  ui.game(game)
}
function reset() {
  loading?.abort()
  loading = null
  runtime.pause()
  touchCrouch = false
  tour = null
  lastPreview = -1
  monitor.reset()
  input?.reset()
  sound.silence()
  view?.clear()
  game = null
}
async function start(index: number) {
  if (loading) return
  reset()
  const entry = ui.get().entries[index - levels.length]
  const theme = entry ? levels.findIndex((l) => l.id === entry.theme) : null
  loading = new AbortController()
  const { signal } = loading
  ui.set({ index, theme, screen: 'loading', error: '', inGame: false, stats: false })
  if (options.sound) sound.unlock()
  let world
  try {
    const [selected] = await Promise.all([
      entry ? loadSelected(entry, signal) : undefined,
      host.afterPaint(signal),
      Promise.allSettled([
        document.fonts.load('600 24px "Manrope Variable"'),
        document.fonts.load('500 48px "IBM Plex Mono"'),
      ]),
    ])
    if (signal.aborted) return
    const level = selected ?? levels[index]
    await loadLightingBake(level, signal)
    if (signal.aborted) return
    if (options.sound) sound.enable(level)
    view ??= new View(canvas)
    world = selected ? renderCampaign(selected) : [buildOffice, buildAirport, buildTunnels][index](level)
    if (world.puddles) world.puddles.clock = () => sound.drops
    await world.finish(view.models, signal)
    // The user can leave while GLBs decode. Never bind a stale scene to the shared canvas.
    if (signal.aborted) return world.dispose()
    view.use(world, options)
    view.render(level.start, performance.now())
    game = new Game(level, progress.session)
    runtime.resume()
    if (document.hidden || !document.hasFocus()) runtime.control('pause')
    else ui.game(game)
  } catch (e) {
    if (world && view?.world !== world) world.dispose()
    if (signal.aborted) return
    reset()
    ui.set({
      screen: 'error',
      error:
        e instanceof CatalogError || (e instanceof Error && /\.(glb|jpg)\b/.test(e.message))
          ? e.message
          : 'Die 3D-Ansicht konnte nicht starten. Prüfe, ob WebGL 2 aktiviert ist.',
    })
    console.error(e)
  } finally {
    if (!signal.aborted) loading = null
  }
}
function change(settings: Partial<Options>, slider?: Slider, persist = true) {
  Object.assign(options, settings)
  if (persist) void progress.patch(settings).then(() => {
    if (progress.warning) ui.set({ storageWarning: progress.warning })
  })
  view?.configure(options)
  if (!options.sound) sound.silence()
  ui.set({ options: { ...options }, stats: options.developer && ui.get().stats }, !slider)
  if (slider) {
    if (slider === 'bob') lastPreview = performance.now() + 1650
    const output = document.getElementById('out-' + slider)
    if (output) output.textContent = display(slider, options[slider])
  }
}
function closeSheet() {
  if (game) ui.game(game)
  else ui.menu()
}
function toggleCrouch() {
  if (game?.mode !== 'play') return
  touchCrouch = !touchCrouch
  ui.game(game)
}
function connectUI() {
  // A second thumb does not generate a click while the first is steering on the canvas.
  root.addEventListener(
    'pointerdown',
    (event) => {
      if (
        event.pointerType === 'touch' &&
        !event.isPrimary &&
        (event.target as Element).closest('[data-act="crouch"]')
      ) {
        event.preventDefault()
        runtime.action('crouch')
      }
    },
    listeners
  )
  root.addEventListener(
    'input',
    (event) => {
      const el = event.target as HTMLInputElement
      const key = el.dataset.option as Slider
      if (key) change({ [key]: el.valueAsNumber }, key)
    },
    listeners
  )
  const transfer = transferActions(ui, progress, opts => change(opts, undefined, false), lifetime.signal)
  ui.listen((a) => {
    if (screen() === 'settings' && transfer(a)) return
    if (!a || ((loading || screen() === 'loading') && a !== 'menu')) return
    if (screen() === 'menu') {
      if (/^level[012]$/.test(a)) return runtime.control({ select: Number(a.at(-1)) })
      if (/^theme[012]$/.test(a)) return ui.set({ theme: Number(a.at(-1)) })
      const selected = ui.get().entries.findIndex((e) => e.id === a)
      if (selected !== -1) return runtime.control({ select: levels.length + selected })
    }
    switch (a) {
      case 'reload':
        if (ui.get().catalogError) {
          ui.set({ catalogError: '' })
          void catalog()
        }
        break
      case 'classics':
      case 'campaign':
      case 'places':
        ui.set({ classics: a === 'classics', theme: null })
        break
      case 'menu':
      case 'next':
      case 'tour':
      case 'stats':
      case 'map':
      case 'pause':
      case 'resume':
        runtime.control(a)
        break
      case 'zoom':
        ui.set({ detail: !ui.get().detail })
        break
      case 'crouch':
        runtime.action('crouch')
        break
      case 'retry':
        runtime.control('restart')
        break
      case 'settings':
      case 'help':
        ui.set({ screen: a })
        break
      case 'defaults':
        change(defaults())
        break
      case 'sound':
      case 'footsteps':
      case 'developer':
      case 'calm':
        change({ [a]: !options[a] })
        break
      case 'qualityUltra':
      case 'qualityHoch':
      case 'qualitySparsam':
        change({ quality: a === 'qualityUltra' ? 'Ultra' : a === 'qualityHoch' ? 'Hoch' : 'Sparsam' })
        break
      case 'close':
        closeSheet()
        break
    }
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'Escape') return
      if (screen() === 'settings' || screen() === 'help') {
        e.preventDefault()
        if (!e.repeat && !transfer('backData')) closeSheet()
      } else if (screen() === 'menu' && ui.get().theme !== null) {
        e.preventDefault()
        ui.set({ theme: null })
      } else if (screen() === 'loading' || screen() === 'error') {
        e.preventDefault()
        runtime.control('menu')
      }
    },
    { ...listeners, capture: true }
  )

  window.addEventListener(
    'resize',
    () => {
      resized = true
    },
    listeners
  )
  window.addEventListener(
    'pagehide',
    (event) => {
      runtime.control('pause')
      if (!event.persisted) {
        runtime.dispose()
        const report = (window as Window & { restlichtDisposed?: (sample: ReturnType<typeof metrics>) => void })
          .restlichtDisposed
        report?.(metrics())
      }
    },
    listeners
  )
}
let resized = false
// Browser test instrumentation can supply only ordinary inputs. Never expose a mutable
// simulation, clock, scene, or camera. No route or test code is bundled in the client.
type Sample = {
  tour: boolean
  id: string
  index: number
  pose: Pose
  now: number
  app: ReturnType<typeof metrics>
  stats: ReturnType<View['stats']>
}
const probe = (window as Window & { restlichtFrame?: (s: Sample) => Command | undefined }).restlichtFrame
let sampledAt = 0
function collect(t: number) {
  if (!game || !view || document.hidden || (!tour && game.mode !== 'play')) return
  sampledAt = performance.now()
  const command = probe?.({
    id: game.level.campaign?.id ?? game.level.id,
    index: ui.get().index,
    tour: !!tour,
    pose: { ...(tour?.pose ?? game.pose) },
    now: t,
    app: metrics(),
    stats: view.stats(),
  })
  if (!tour) sample(runtime, command ?? input.read())
}
function simulate({
  dt,
  actions,
  held,
  deltas,
}: Tick<'crouch', 'forward' | 'right' | 'turn' | 'crouch', 'lookX' | 'lookY'>) {
  if (!game || game.mode !== 'play') return
  const before = game.started
  for (const action of actions) if (action === 'crouch') toggleCrouch()
  const integrated = game.fixed(
    {
      forward: held.forward ?? 0,
      right: held.right ?? 0,
      turn: held.turn ?? 0,
      crouch: touchCrouch || !!held.crouch,
      lookX: deltas.lookX ?? 0,
      lookY: deltas.lookY ?? 0,
    },
    dt,
    sampledAt
  )
  if (integrated) input.consumed()
  if (!before && game.started) ui.game(game)
}
function draw({ now: t }: Frame) {
  if (!game || !view || document.hidden) return
  if (resized && !tour && game.mode !== 'play') view.render(game.pose, t)
  resized = false
  if (tour || game.mode === 'play' || (game.mode === 'result' && !runtime.paused)) {
    if (tour) {
      tour.update(Math.min(0.08, Math.max(0, t - lastTourFrame) / 1000))
      lastTourFrame = t
      view.render(tour.pose, t, 'tour')
      sound.update(tour.pose)
    } else {
      const contact = view.render(game.pose, t)
      sound.update(game.pose)
      if (game.mode === 'result') {
        runtime.pause()
        input.reset()
        sound.silence()
        monitor.reset()
        const finished = game
        void progress.finish(finished).then(() => {
          if (game !== finished || lifetime.signal.aborted) return
          ui.set({ storageWarning: progress.warning })
          ui.game(finished)
        })
      } else if (contact && options.sound && options.footsteps) sound.footstep(game.pose.crouch, game.pose)
    }
    if (options.developer && ui.get().stats) monitor.update(t, view)
  } else if (game.mode === 'pause' && root.dataset.screen === 'settings') {
    view.render(game.pose, t, t < lastPreview ? 'preview' : 'play')
  }
  if (game.started && (game.mode === 'play' || game.mode === 'map') && t - lastClock >= 70) {
    lastClock = t
    ui.clock(game.elapsed)
  }
}
runtime.add({
  id: 'shell',
  start() {
    ui = createUI(root, options, () => touchCrouch, progress)
    connectUI()
  },
  dispose() {
    lifetime.abort()
    ui?.dispose()
    progress.close()
  },
})
runtime.add({
  id: 'game',
  dependsOn: ['shell'],
  start: connect,
  control,
  sample: collect,
  tick: simulate,
  dispose() {
    reset()
    input?.dispose()
    view?.dispose()
    sound.dispose()
  },
})
runtime.add({ id: 'presentation', dependsOn: ['game'], render: draw })
runtime.add(host)
runtime.start()
runtime.pause()
