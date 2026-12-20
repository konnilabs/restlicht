import type { CampaignLevel, Point } from '../../src/campaign'
import type { Rect } from '../../src/types'
import type { Analysis } from './analyzer'
import { traversable } from './analyzerNavigation'

const n = (v: number) => +v.toFixed(2)
const metric = (v: number) => v.toFixed(1).replace('.', ',')
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const amber = '#ffbf53',
  teal = '#56e5d3',
  white = '#edf2ee',
  gray = '#97a8b3'
const coral = '#f48877',
  violet = '#bd9cff',
  blue = '#7dc5f2',
  paper = '#0b1115'
const mark =
  'M16 13L29 16.25V83.75L16 87ZM35 17.75L46 20.5V79.5L35 82.25ZM51 21.75L61 24.25V75.75L51 78.25ZM65 25.25L74 27.5V72.5L65 74.75ZM78 28.5L86 30.5V69.5L78 71.5Z'

const label = (x: number, y: number, s: string, cls = 'note', anchor = 'start', color = gray) =>
  `<text x="${n(x)}" y="${n(y)}" class="${cls}" text-anchor="${anchor}" fill="${color}">${esc(s)}</text>`
const path = (d: string, color: string, width = 2, fill = 'none') =>
  `<path d="${d}" stroke="${color}" fill="${fill}" stroke-width="${n(width)}"/>`
const circle = (x: number, y: number, r: number, color: string, fill = paper, width = 2) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${color}" stroke-width="${n(width)}"/>`
const group = (x: number, y: number, content: string) => `<g transform="translate(${n(x)} ${n(y)})">${content}</g>`

// The SVG is self-contained. In thumbnails the initial layer set is visible.
// Opening the file directly enables independent mouse and keyboard toggles.
export function plan(level: CampaignLevel, report: Analysis): string {
  const { width, depth, campaign: c, walls, obstacles, start, exit } = level
  const { rooms, title, slot, lights } = c
  const scale = Math.min(1080 / width, 874 / depth)
  const w = width * scale,
    h = depth * scale
  const left = 607 - w / 2,
    top = 603 - h / 2
  const position = (p: Point) => `${n(p.x * scale)} ${n(p.z * scale)}`
  const at = (p: Point, content: string) => group(p.x * scale, p.z * scale, content)
  const box = (r: Rect, min = 0) => {
    const rw = Math.max(min, r.w * scale),
      rh = Math.max(min, r.d * scale)
    return `M${n(r.x * scale - rw / 2)} ${n(r.z * scale - rh / 2)}h${n(rw)}v${n(rh)}h-${n(rw)}z`
  }
  const route = 'M' + report.route.map(position).join('L')
  const shell = walls.filter((r) => r.surface === 'solid' || r.surface === 'upright')
  const glass = walls.filter((r) => r.surface === 'glass' || r.surface === 'window')
  const furniture = obstacles.filter((p) => p.kind !== 'chair' && p.kind !== 'plant' && p.kind !== 'pillar')
  const rounded = obstacles.filter((p) => p.kind === 'chair' || p.kind === 'plant' || p.kind === 'pillar')
  const features = rooms.filter((r) => r.landmark)
  const mounts = c.instances.filter((a) => a.x >= 0 && a.x <= width && a.z >= 0 && a.z <= depth)
  const mountWalls = new Map(walls.map((r) => [r.id, r]))
  const used = new Set(mounts.map((a) => a.mount))
  const carriers = rooms.filter((r) => used.has('floor/' + r.id) || used.has('ceiling/' + r.id))
  const backplates = walls.filter((r) => used.has(r.id))
  // Runtime obstacles and walls are in world metres. Inspect the actual swept
  // route again, so a stale report can be overlaid on a changed map for QA.
  const barriers = [...walls, ...obstacles, ...(level.lowCeilings ?? []).filter((r) => r.clearance < 1.2)]
  const conflicts = report.route.slice(1).flatMap((b, i) => {
    const a = report.route[i]
    return traversable(a, b, barriers) ? [] : [`M${position(a)}L${position(b)}`]
  })
  const emphasis = Math.max(4.6, Math.min(7.5, 0.47 * scale))
  const icons = {
    structure: path('M-8 8V-7H8v7', '#d7e1e4', 3.5),
    furniture: path('M-9 -6h18v12h-18Z', '#acbfc8', 1.5, '#506571'),
    lights: circle(0, 0, 6, '#ffe7a7', 'none') + circle(0, 0, 2, '#ffe7a7', '#ffe7a7'),
    mounts: path('M-8 0h16M0 -8v16', violet),
    branches: circle(0, 0, 6, blue, paper, 3),
    ends: path('M-5 -5L5 5M-5 5L5 -5', coral, 3),
    solution: path('M-9 5h8V-5H9', amber, 4),
    conflicts: path('M0 -9L10 8H-10Z', '#ff5368', 2),
  }
  type Layer = keyof typeof icons
  const layers: [Layer, string, string, boolean, string][] = [
    [
      'structure',
      'Wände',
      String(walls.length),
      true,
      path(shell.map((r) => box(r, 3.8)).join(''), 'none', 0, '#d7e1e4') +
        path(glass.map((r) => box(r, 3.8)).join(''), 'none', 0, '#519eba'),
    ],
    [
      'furniture',
      'Einrichtung',
      String(obstacles.length),
      true,
      path(furniture.map((r) => box(r)).join(''), '#66808d', 1, '#445764') +
        rounded
          .map((r) => circle(r.x * scale, r.z * scale, Math.min(r.w, r.d) * scale * 0.46, '#66808d', '#445764', 1))
          .join(''),
    ],
    [
      'lights',
      'Lichtanker',
      String(lights.length),
      false,
      lights
        .map((l) => {
          const color = '#' + l.color.toString(16).padStart(6, '0')
          return at(
            l,
            `<title>${esc(l.mount)} · ${metric(l.y)} m</title>` +
              circle(0, 0, 4, color, paper, 1.8) +
              circle(0, 0, 1, color, color, 1)
          )
        })
        .join(''),
    ],
    [
      'mounts',
      'Montagepunkte',
      String(mounts.length),
      false,
      '<g opacity=".3" stroke-dasharray="4 5">' +
        path(carriers.map((r) => box(r)).join(''), violet, 1) +
        '</g>' +
        path(backplates.map((r) => box(r, 4)).join(''), 'none', 0, '#8467b2') +
        mounts
          .map((a) => {
            const wall = mountWalls.get(a.mount)
            const symbol = wall ? (wall.w > wall.d ? 'M-6 0H6' : 'M0 -6V6') : 'M-3 0H3M0 -3V3'
            return at(a, `<title>${esc(a.id)} → ${esc(a.mount)} · ${metric(a.y)} m</title>` + path(symbol, violet, 2))
          })
          .join(''),
    ],
    [
      'branches',
      'Abzweige',
      String(report.junctions.length),
      true,
      report.junctions.map((id) => at(rooms[id], circle(0, 0, 5.5, blue, paper, 2.5))).join(''),
    ],
    [
      'ends',
      'Sackgassen',
      String(report.ends.length),
      true,
      report.depths
        .map(({ end, depth }) => at(rooms[end], `<title>Tiefe ${metric(depth)} m</title>` + icons.ends))
        .join(''),
    ],
    ['solution', 'Lösungsweg', '', true, path(route, paper, emphasis + 3) + path(route, amber, emphasis)],
    [
      'conflicts',
      'Wegkonflikte',
      String(conflicts.length),
      !!conflicts.length,
      conflicts.map((d) => path(d, '#ff5368', 12)).join(''),
    ],
  ]
  const controls = layers
    .map(
      ([key, text, count, shown], i) =>
        `<g role="button" class="layer" data-key="${key}" tabindex="0" aria-pressed="${shown}" aria-label="${text}"
      transform="translate(1228 ${448 + i * 58})">
      <rect x="-10" y="-25" width="337" height="50" rx="6" fill="transparent"/>
      ${group(14, 0, icons[key])}
      ${label(42, 7, text, 'control', 'start', white)}
      ${label(264, 6, count, 'num', 'end')}
      <rect x="290" y="-10" width="20" height="20" rx="4" fill="none" stroke="#69808d" stroke-width="2"/>
      <path class="check" d="M294 -1l5 5 7 -9" fill="none" stroke="${amber}" stroke-width="2.8"/>
    </g>`
    )
    .join('')
  const order: Layer[] = ['structure', 'furniture', 'solution', 'branches', 'ends', 'mounts', 'lights', 'conflicts']
  const layerArt = order
    .map((key) => {
      const [, , , visible, art] = layers.find(([k]) => k === key)!
      return `<g id="layer-${key}" display="${visible ? 'inline' : 'none'}">${art}</g>`
    })
    .join('')
  const meter = width > 85 ? 20 : 10,
    step = (meter * scale) / 4
  const ruler = Array.from(
    { length: 4 },
    (_, i) =>
      `<rect x="${n(i * step)}" width="${n(step)}" height="8" fill="${i % 2 ? paper : '#d7e1e4'}" stroke="#d7e1e4"/>`
  ).join('')
  const home = `<g transform="rotate(${n((-start.yaw * 180) / Math.PI)})">${circle(0, 0, 14, white, paper, 2.5)}
    <path d="M0 -10L8 8L0 4L-8 8Z" fill="${white}"/></g>`
  const goal = circle(0, 0, 14, teal, paper, 2.5) + path('M-6 -6v12M0 -6v12M6 -6v12', teal, 3)
  const diamond = path('M0 -10L10 0L0 10L-10 0Z', amber, 2, paper)
  const border = '#35434c'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200"
    role="group" aria-labelledby="title description" stroke-linecap="round" stroke-linejoin="round">
    <title id="title">RESTLICHT · ${esc(level.name)} ${slot} · ${esc(title)}</title>
    <desc id="description">Maßstäblicher Grundriss mit ${report.branches} Abzweigen auf dem Lösungsweg. Die Ebenen lassen sich einzeln ein- und ausblenden.</desc>
    <defs>
      <pattern id="grid" patternUnits="userSpaceOnUse" width="${n(2 * scale)}" height="${n(2 * scale)}">
        <path d="M${n(2 * scale)} 0H0V${n(2 * scale)}" fill="none" stroke="#2b3841" stroke-width="1"/>
      </pattern>
    </defs>
    <style>
      text {font-family:Arial,Helvetica,sans-serif}
      .eyebrow,.note,.num {font-family:Menlo,Consolas,monospace;font-size:17px}
      .eyebrow {letter-spacing:2.5px;font-weight:bold}
      .heading {font-weight:bold;font-size:42px}
      .body,.control {font-size:21px}
      .big {font-size:56px;font-weight:bold}
      .layer {cursor:pointer;outline:none}
      .layer:hover rect:first-child,.layer:focus rect:first-child {fill:#21313b}
      .layer[aria-pressed=false] .check {display:none}
      .layer[aria-pressed=false] .control {fill:#94a5b1}
    </style>
    <rect width="1600" height="1200" fill="${paper}"/>
    <path d="${mark}" fill="${amber}" transform="translate(50 24) scale(.43)"/>
    ${label(104, 52, 'RESTLICHT    /    ' + level.name.toUpperCase() + ' ' + String(slot).padStart(2, '0'), 'eyebrow', 'start', amber)}
    ${label(56, 105, title, 'heading', 'start', white)}
    ${label(1150, 96, c.difficulty, 'body', 'end')}
    ${path('M56 133H1150M1190 36V1164M56 1080H1150', border, 1.5)}
    ${group(
      left,
      top,
      `
      <rect width="${n(w)}" height="${n(h)}" fill="#19242c"/>
      <rect width="${n(w)}" height="${n(h)}" fill="url(#grid)"/>
      ${path(features.map((r) => box(r)).join(''), 'none', 0, '#493827')}
      ${layerArt}
      ${features.map((r) => at(r, `<title>${esc(r.landmark!)}</title>` + diamond)).join('')}
      ${at(start, home)}
      ${at(exit, goal)}
    `
    )}
    ${group(58, 1132, ruler + label(4 * step + 18, 10, meter + ' m', 'num', 'start', white))}
    ${group(495, 1136, home + label(26, 7, 'Start', 'body', 'start', white))}
    ${group(663, 1136, goal + label(26, 7, 'Ziel', 'body', 'start', white))}
    ${group(804, 1136, diamond + label(26, 7, features[0]?.landmark ?? 'Landmarke', 'body', 'start', white))}
    ${group(1120, 1135, path('M0 -18L9 4L0 0L-9 4Z', gray, 1.5, gray) + label(0, 24, 'N', 'num', 'middle'))}
    ${label(1230, 55, 'KÜRZESTER WEG', 'eyebrow')}
    ${label(1228, 122, metric(report.length) + ' m', 'big', 'start', amber)}
    ${label(1230, 166, 'Abzweige am Weg', 'body', 'start', white)}
    ${label(1541, 166, String(report.branches), 'body', 'end', white)}
    ${label(1230, 207, 'Schleifen', 'body', 'start', white)}
    ${label(1541, 207, String(report.cycles), 'body', 'end', white)}
    ${label(1230, 248, 'Räume', 'body', 'start', white)}
    ${label(1541, 248, String(rooms.length), 'body', 'end', white)}
    ${label(1230, 289, 'Ersetzbare Kanten', 'body', 'start', white)}
    ${label(1541, 289, report.replaceable === null ? '–' : metric(100 * report.replaceable) + ' %', 'body', 'end', white)}
    ${path('M1230 337H1543M1230 922H1543', border, 1.5)}
    ${label(1230, 389, 'EBENEN', 'eyebrow')}
    ${controls}
    ${label(1230, 974, 'GRUNDRISS', 'eyebrow')}
    ${label(1230, 1017, metric(width) + ' × ' + metric(depth) + ' m', 'body', 'start', white)}
    ${label(1230, 1054, 'Deckenhöhe ' + level.ceiling.toFixed(2).replace('.', ',') + ' m', 'body', 'start', white)}
    ${label(1230, 1117, 'Seed ' + level.seed)}
    ${label(1230, 1150, c.id + ' / ' + (c.revision.slice(0, 10) || 'Entwurf'))}
    <script><![CDATA[
      for (const button of document.querySelectorAll('[data-key]')) {
        function toggle() {
          const enabled = button.getAttribute('aria-pressed') !== 'true'
          button.setAttribute('aria-pressed',String(enabled))
          document.getElementById('layer-' + button.dataset.key).setAttribute('display',enabled?'inline':'none')
        }
        button.addEventListener('click', toggle)
        button.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle() }
        })
      }
    ]]></script>
  </svg>`
}
