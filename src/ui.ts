import { qualities } from '@engine/lighting'
import { mount, type Descriptor as Node } from '@engine/xtend'
import { levels } from './levels'
import { formatTime, type Game } from './sim'
import type { Preview, Progress } from './storage'
import type { Level, Options, Pose } from './types'
import type { CatalogEntry } from './campaign'
import { sliders, display, type Slider } from './options'
import { floorPlan } from './map'

type Child = Node | string | false
const h = (tag: string, attributes: Record<string, string | number | boolean>, ...children: Child[]): Node => ({
  type: 'element',
  tag,
  attributes,
  children: children
    .filter((c) => c !== false)
    .map((c) => (typeof c === 'string' ? { type: 'text', text: c } : (c as Node))),
})
const el = (tag: string, cl: string, ...c: Child[]) => h(tag, { class: cl }, ...c)
const row = (cl: string, ...c: Child[]) => el('div', cl, ...c)
const span = (cl: string, ...c: Child[]) => el('span', cl, ...c)
const key = (name: string) => el('kbd', '', name)
function icon(
  name:
    | 'arrow'
    | 'close'
    | 'pause'
    | 'replay'
    | 'map'
    | 'crouch'
    | 'keyboard'
    | 'settings'
    | 'clock'
    | 'cup'
    | 'sound'
    | 'mute'
    | 'mouse'
) {
  return h('i', { 'aria-hidden': true, class: 'icon i-' + name })
}
function button(action: string, label: string, cl: string, ...children: Child[]) {
  return h(
    'button',
    { 'data-act': action, 'aria-label': label, class: cl, type: 'button' },
    ...(children.length ? children : [label])
  )
}
const action = (id: string, label: string, primary = false) =>
  button(id, label, 'big' + (primary ? ' yellow' : ''), label, icon(id === 'retry' ? 'replay' : 'arrow'))
const close = () => button('close', 'Schließen', 'square', icon('close'))
const brand = () => row('brand', h('img', { src: '/icons/mark.svg', alt: '' }), el('h1', '', 'RESTLICHT'))
export type Screen =
  | 'menu'
  | 'loading'
  | 'error'
  | 'play'
  | 'tour'
  | 'map'
  | 'pause'
  | 'result'
  | 'settings'
  | 'help'
type State = {
  transfer: { message: string; busy?: boolean; preview?: Preview; takeSettings?: boolean } | null
  storageWarning: string
  screen: Screen
  stats: boolean
  tourHint: boolean
  index: number
  classics: boolean
  theme: number | null
  entries: CatalogEntry[]
  catalogError: string
  detail: boolean
  options: Options
  best: (number | null)[]
  hud: { time: number; started: boolean; crouched: boolean }
  result: { ms: number; old: number | null; best: number | null; maps: number; record: boolean }
  error: string
  inGame: boolean
}

const serial = (slot: number) => String(slot).padStart(2, '0')
const score = (time: number | null) => (time === null ? 'Keine Bestzeit' : formatTime(time))

function cover(s: State, i: number, poster = false) {
  const { name, id, time } = levels[i]
  const slots = s.entries.filter((e) => e.theme === id).length
  const done = s.entries.filter((e, j) => e.theme === id && s.best[levels.length + j] !== null).length
  const progress = s.classics ? score(s.best[i]) : done + ' von ' + slots + ' geschafft'
  const content = [
    h('img', { class: 'cover', src: '/' + id + '.jpg', alt: '', draggable: false }),
    span('shade'),
    span('cardhead', span('number', serial(i + 1)), span('time', icon('clock'), time)),
    span('caption', span('location', name), span('best', icon('cup'), progress)),
  ]
  if (poster) return row('card poster ' + id, ...content)
  return button(
    (s.classics ? 'level' : 'theme') + i,
    name + (s.classics ? ' starten' : ' wählen') + ', ' + progress,
    'card ' + id,
    ...content,
    span('go', icon('arrow'))
  )
}

function selection(s: State) {
  if (!s.classics && !s.entries.length)
    return row(
      'unavailable',
      el('p', 'explainer', s.catalogError || 'Kampagne wird geladen …'),
      !!s.catalogError && button('reload', 'Erneut versuchen', 'tool', icon('replay'), 'Erneut versuchen')
    )
  if (s.theme === null) return row('cards', ...levels.map((_, i) => cover(s, i)))
  const theme = levels[s.theme]
  const routes = s.entries.flatMap((e, i) => {
    if (e.theme !== theme.id) return []
    const time = score(s.best[levels.length + i])
    return [
      button(
        e.id,
        theme.name + ' ' + serial(e.slot) + ', ' + e.title + ', ' + e.difficulty + ', ' + time + ', starten',
        'route',
        span('number', serial(e.slot)),
        span('route-name', span('route-title', e.title), span('difficulty', e.difficulty)),
        span('best', icon('cup'), time),
        span('go', icon('arrow'))
      ),
    ]
  })
  return row('chapter', cover(s, s.theme, true), row('routes', ...routes))
}

function menu(state: State) {
  const { options, classics, theme } = state
  const mode = (id: string, label: string, active: boolean) =>
    h('button', { 'data-act': id, class: active ? 'active' : '', 'aria-pressed': active }, label)
  return row(
    'menu',
    row(
      'inner',
      el(
        'header',
        'mast',
        brand(),
        row(
          'tools',
          button(
            'sound',
            options.sound ? 'Ton ausschalten' : 'Ton einschalten',
            'tool sound',
            icon(options.sound ? 'sound' : 'mute')
          ),
          button('help', 'Steuerung', 'tool', icon('keyboard'), span('', 'Steuerung')),
          button('settings', 'Einstellungen', 'tool', icon('settings'), span('', 'Einstellungen'))
        )
      ),
      el('p', 'intro', 'Finde den Ausgang aus Lichtlamellen und verbessere deine Zeit.'),
      row(
        'section-title',
        el('h2', 'micro', classics || theme !== null ? 'Level wählen' : 'Ort wählen'),
        span('line'),
        theme === null
          ? row('segments', mode('campaign', 'Kampagne', !classics), mode('classics', 'Klassiker', classics))
          : button('places', 'Alle Orte', 'tool back', icon('arrow'), 'Alle Orte')
      ),
      selection(state),
      row(
        'menufoot',
        row(
          'playkeys',
          span('', key('W'), key('A'), key('S'), key('D'), 'Gehen'),
          span('', icon('mouse'), 'Umsehen'),
          span('', key('M'), 'Karte'),
          span('', key('Esc'), 'Pause')
        ),
        span('touchkeys', 'Links gehen · Rechts umsehen'),
        span('version', 'V 1.0.0')
      )
    )
  )
}
function transfer(state: NonNullable<State['transfer']>, warning: string) {
  const { preview, message, busy, takeSettings } = state
  const count = (label: string, value: number) => row('option', label, span('mono', String(value)))
  return row('scrim', row('sheet data-transfer',
    row('sheethead', el('h2', '', preview ? 'Import prüfen' : 'Spieldaten'),
      !busy && button('backData', 'Zurück', 'square', icon('close'))),
    !!warning && el('p', 'storage-warning', warning),
    !!message && h('p', { class: 'explainer', role: 'status' }, message),
    !busy && (preview ? row('',
      count('Neue Bestzeiten', preview.fresh),
      count('Verbesserungen', preview.faster),
      count('Lokal gleich oder schneller', preview.kept),
      count('Andere Kartenversion', preview.skipped),
      !!preview.data.settings && h('button', {
        'data-act': 'takeSettings', class: 'option', role: 'switch', 'aria-checked': !!takeSettings,
      }, 'Einstellungen übernehmen', span('switch')),
      action('applyData', 'Import bestätigen', true),
      action('cancelData', 'Abbrechen')
    ) : row('',
      el('p', 'explainer', 'Übertrage gespeicherte Bestzeiten und Einstellungen per Datei. Pro Kartenversion bleibt die schnellste Zeit erhalten.'),
      action('exportData', 'Daten exportieren', true),
      action('importData', 'Daten importieren'),
      action('backData', 'Zurück')
    ))
  ))
}
function settings({ storageWarning, options: o, inGame }: State) {
  const select = (name: string, live: boolean) =>
    h('button', { 'data-act': 'quality' + name, class: live ? 'active' : '', 'aria-pressed': live }, name)
  function toggle(id: 'calm' | 'sound' | 'footsteps' | 'developer', name: string, hint?: Node) {
    return h(
      'button',
      { 'data-act': id, class: 'option', role: 'switch', 'aria-checked': o[id] },
      hint ? span('option-label', name, hint) : name,
      span('switch')
    )
  }
  return row(
    'scrim ' + (inGame ? 'preview' : ''),
    row(
      'sheet settings',
      row('sheethead', el('h2', '', 'Einstellungen'), close()),
      !!storageWarning && el('p', 'storage-warning', storageWarning),
      row(
        'option',
        'Grafik',
        row('segments', ...qualities.map((q) => select(q, q === o.quality)))
      ),
      ...(Object.keys(sliders) as Slider[]).map((id) => {
        const { min, max, name, step } = sliders[id]
        return h(
          'label',
          { class: 'range' },
          span('pair', name, h('output', { id: 'out-' + id }, display(id, o[id]))),
          h('input', { type: 'range', 'data-option': id, min, max, step, value: o[id], 'aria-label': name })
        )
      }),
      toggle('calm', 'Ruhiges Licht'),
      toggle('sound', 'Ton'),
      toggle('footsteps', 'Eigene Schritte'),
      toggle(
        'developer',
        'Entwicklermodus',
        span('dev-shortcuts', key('K'), 'Kamerafahrt', key('I'), 'Statistik')
      ),

      button('data', 'Spieldaten', 'option', 'Spieldaten', span('file-action', 'Export und Import', icon('arrow'))),
      row(
        'actions',
        button('defaults', 'Zurücksetzen', 'subtle'),
        button('close', 'Fertig', 'big yellow', 'Fertig', icon('arrow'))
      )
    )
  )
}
function help(developer: boolean) {
  return row(
    'scrim',
    row(
      'sheet',
      row('sheethead', el('h2', '', 'Steuerung'), close()),
      el(
        'p',
        'explainer',
        'Gehe durch die türkis leuchtenden Lamellen. Die Zeit läuft ab der ersten Bewegung oder dem ersten Blick auf die Karte.'
      ),
      ...[
        ['Gehen', 'W A S D  /  ↑ ↓'],
        ['Ducken', 'Shift halten'],
        ['Umsehen', 'Maus  /  ← →'],
        ['Maus einfangen', 'Klicken'],
        ['Maus frei bewegen', 'Ziehen'],
        ['Karte', 'M  /  5'],
        ['Pause', 'Esc'],
        ...(developer
          ? [
              ['Kamerafahrt', 'K'],
              ['Statistik', 'I'],
              ['Prüflicht · Hoch und Ultra', 'F'],
              ['Deckenpanel · Office 01', 'L'],
            ]
          : []),
      ].map(([a, b]) => row('option', a, span('mono', b))),
      el(
        'p',
        'explainer',
        'Auf dem Touchscreen gehst du links und siehst dich rechts um. Tippe auf die Figur, um dich zu ducken oder aufzustehen. Auf der Karte läuft die Zeit weiter.'
      ),
      action('close', 'Zurück', true)
    )
  )
}
function developerControls(s: State) {
  const touring = s.screen === 'tour'
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
  const metric = (label: string) => row('metric', label, el('b', '', '–'))
  const tool = (id: string, label: string, active: boolean, text: string) =>
    h('button', { 'data-act': id, 'aria-label': label, class: 'square', 'aria-pressed': active }, text)
  return row(
    'developer',
    touch &&
      row(
        'devkeys',
        tool('tour', touring ? 'Kamerafahrt beenden' : 'Kamerafahrt starten', touring, 'K'),
        tool('stats', 'Statistik', s.stats, 'I')
      ),
    s.stats &&
      h(
        'aside',
        { id: 'dev-stats', 'aria-label': 'Renderstatistik' },
        row('perf-line', span('', el('b', '', '–'), ' FPS'), span('', el('b', '', '–'), ' ms')),
        h('canvas', { width: 288, height: 32, 'aria-hidden': true }),
        metric('Draw Calls'),
        metric('Dreiecke'),
        metric('Geometrien'),
        metric('Texturen'),
        metric(s.options.quality)
      )
  )
}

function screen(s: State): Node {
  const { screen, index, hud, result } = s
  const entry = s.entries[index - levels.length]
  const level = entry ? levels.find((l) => l.id === entry.theme)! : levels[index]
  const label = entry ? level.name + ' ' + serial(entry.slot) : level.name
  const tag = span('micro tag', entry ? label + ' / ' + entry.title : serial(index + 1) + ' / ' + level.name)
  const stat = (caption: string, value: string) => row('option', caption, span('mono', value))
  switch (screen) {
    case 'menu':
      return menu(s)
    case 'settings':
      return s.transfer ? transfer(s.transfer, s.storageWarning) : settings(s)
    case 'help':
      return help(s.options.developer)
    case 'error':
      return row(
        'scrim',
        row(
          'sheet',
          el('h2', '', 'Laden fehlgeschlagen'),
          el('p', 'explainer', s.error),
          action('retry', 'Erneut versuchen', true),
          action('menu', 'Zur Auswahl')
        )
      )
    case 'loading':
      return row(
        'scrim loading',
        row(
          'load',
          brand(),
          span('progress'),
          span('micro', label + ' wird geladen …'),
          button('menu', 'Abbrechen', 'subtle')
        )
      )
    case 'pause':
      return row(
        'scrim',
        row(
          'sheet',
          tag,
          el('h2', '', 'Pause'),
          action('resume', 'Fortsetzen', true),
          action('retry', 'Erneut versuchen'),
          action('settings', 'Einstellungen'),
          action('menu', 'Zur Auswahl')
        )
      )
    case 'result':
      return row(
        'scrim',
        row(
          'sheet',
          tag,
          el('h2', '', 'Ausgang erreicht'),
          row('resulttime', formatTime(result.ms)),
          !!s.storageWarning && el('p', 'storage-warning', s.storageWarning),
          result.record && row('record', icon('cup'), 'Neue Bestzeit'),
          stat('Bisherige Bestzeit', formatTime(result.old)),
          stat('Aktuelle Bestzeit', formatTime(result.best)),
          stat('Kartenaufrufe', String(result.maps)),
          action('retry', 'Erneut versuchen', true),
          index + 1 < levels.length + (entry ? s.entries.length : 0) && action('next', 'Nächstes Level'),
          action('menu', 'Zur Auswahl')
        )
      )
    case 'tour':
      return row(
        'hud tour',
        s.tourHint && row('tour-notice', 'Kamerafahrt', key('K'), 'Beenden'),
        developerControls(s)
      )
    case 'play':
    case 'map': {
      const map = screen === 'map'
      return row(
        'hud ' + (map ? 'map' : 'run'),
        row(
          'hudbar',
          row('hudclock', span('micro', label), h('time', { id: 'timer' }, formatTime(hud.time))),
          row(
            'hudtools',
            !map &&
              (navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches) &&
              h(
                'button',
                {
                  type: 'button',
                  class: 'square crouch',
                  'data-act': 'crouch',
                  'aria-label': 'Ducken',
                  'aria-pressed': hud.crouched,
                },
                icon('crouch')
              ),
            button('map', map ? 'Karte schließen' : 'Karte', 'square', icon(map ? 'close' : 'map')),
            button('pause', 'Pause', 'square', icon('pause'))
          )
        ),
        !map && s.options.developer && developerControls(s),
        map &&
          row(
            'plan',
            h(
              'div',
              { class: 'mapview' + (s.detail ? ' detail' : ''), tabindex: s.detail ? '0' : '-1' },
              h('canvas', { id: 'floorplan', 'aria-label': 'Grundriss mit Blickrichtung und Ausgang' })
            ),
            row(
              'legend',
              span('you', 'Du'),
              span('target', 'Ausgang'),
              !!entry && button('zoom', s.detail ? 'Übersicht' : 'Vergrößern', 'tool')
            )
          ),
        !map &&
          !hud.started &&
          row(
            'hints',
            row(
              'playkeys',
              span('', key('W'), key('A'), key('S'), key('D'), 'Gehen'),
              span('', key('Shift'), 'Ducken'),
              span('', icon('mouse'), 'Klicken oder ziehen'),
              span('', key('M'), 'Karte')
            ),
            row('touchkeys', span('', 'Links gehen'), span('', 'Rechts umsehen'))
          )
      )
    }
  }
}

export function createUI(root: HTMLElement, options: Options, touchCrouch: () => boolean, progress: Progress) {
  const best = (entries: CatalogEntry[]) => [...levels, ...entries].map(progress.best)
  const initial: State = {
    storageWarning: progress.warning,
    transfer: null,
    screen: 'menu',
    stats: false,
    tourHint: false,
    index: 0,
    options: { ...options },
    best: best([]),
    entries: [],
    classics: false,
    theme: null,
    catalogError: '',
    detail: false,
    hud: { time: 0, started: false, crouched: false },
    result: { ms: 0, best: null, old: null, maps: 0, record: false },
    error: '',
    inGame: false,
  }
  let map: { level: Level; pose: Pose } | undefined
  const shell = mount(
    root,
    initial,
    (state) => {
      root.dataset.screen = state.screen
      return screen(state)
    },
    {
      name: 'restlicht',
      textTarget: '#timer',
      afterPaint(state) {
        const dest = root.querySelector<HTMLCanvasElement>('#floorplan')
        if (dest && map) floorPlan(map.level, map.pose, dest, state.detail)
      },
    }
  )
  const { get, set } = shell
  return {
    ...shell,
    catalog: (entries: CatalogEntry[]) => set({ entries, best: best(entries), catalogError: '' }),
    menu: () => {
      map = undefined
      set({ screen: 'menu', stats: false, inGame: false, best: best(get().entries) })
    },
    clock: (ms: number) => shell.text(formatTime(ms)),
    game: (game: Readonly<Game>) => {
      const { mode, pose, level, started, elapsed, previousBest, best, maps, record } = game
      map = mode === 'map' ? { level, pose: { ...pose } } : undefined
      set({
        screen: mode,
        inGame: true,
        detail: false,
        hud: { started, time: elapsed, crouched: touchCrouch() },
        ...(mode === 'result' && { result: { ms: elapsed, old: previousBest, best, maps, record } }),
      })
    },
  }
}
