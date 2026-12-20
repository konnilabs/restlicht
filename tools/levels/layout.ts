import { pose } from '../../src/levels'
import type { CampaignLevel, Room, Wall, Portal } from '../../src/campaign'
import type { Place } from '../../src/types'
import { airportHall } from './airportHall'

const themes = {
  office: { name: 'Office', time: '21:17', cell: 7.5, ceiling: 3.06, feature: 'Kopierraum', narrow: 2.2, wide: 3.8 },
  airport: { name: 'Airport', time: '05:42', cell: 10, ceiling: 7.25, feature: 'Gate', narrow: 3.2, wide: 6 },
  tunnels: { name: 'Tunnels', time: '02:08', cell: 6, ceiling: 3.35, feature: 'Pumpenraum', narrow: 2.1, wide: 3.4 },
}
export const schema = 1,
  generator = 1
export const mapId = (theme: Place, slot: number) => theme + '-' + String(slot).padStart(2, '0')
function profile(
  theme: Place,
  slot: number,
  title: string,
  cols: number,
  rows: number,
  recent: number,
  length: number,
  branches: number,
  loops: number,
  motif: 'ring' | 'wings' | 'nested' | 'hall' | 'twin' | 'bridge' | 'bend' | 'core' | 'chain'
) {
  return {
    theme,
    slot,
    id: mapId(theme, slot),
    title,
    cols,
    rows,
    recent,
    length,
    branches,
    loops,
    motif,
    ...themes[theme],
  }
}
export const profiles = [
  profile('office', 1, 'Spätschicht', 7, 6, 0.68, 128, 6, 2, 'ring'),
  profile('office', 2, 'Querflügel', 8, 7, 0.71, 151, 8, 3, 'wings'),
  profile('office', 3, 'Glasarchiv', 9, 8, 0.78, 175, 10, 4, 'nested'),
  profile('airport', 1, 'Letzter Aufruf', 9, 8, 0.77, 262, 12, 5, 'hall'),
  profile('airport', 2, 'Doppelterminal', 11, 9, 0.79, 325, 16, 7, 'twin'),
  profile('airport', 3, 'Transitsteg', 12, 10, 0.8, 392, 20, 9, 'bridge'),
  profile('tunnels', 1, 'Rücklauf', 14, 12, 0.925, 415, 20, 10, 'bend'),
  profile('tunnels', 2, 'Druckkammer', 16, 14, 0.947, 523, 26, 13, 'core'),
  profile('tunnels', 3, 'Unterstrom', 19, 15, 0.956, 631, 32, 16, 'chain'),
]
export type Profile = (typeof profiles)[number]

// Seeds belong to domains. A change to a fitting cannot move a wall or change the searchers.
export function stream(seed: number, domain: string) {
  let s = seed >>> 0
  for (const c of domain) s = Math.imul(s ^ c.charCodeAt(0), 16777619)
  return () => {
    let v = (s = (s + 0x6d2b79f5) | 0)
    v = Math.imul(v ^ (v >>> 15), v | 1)
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
type Edge = [number, number]
type Graph = number[][]
function link(g: Graph, a: number, b: number) {
  if (g[a].includes(b)) return
  g[a].push(b)
  g[b].push(a)
}
function path(g: Graph, from: number, to: number) {
  const prev = new Int32Array(g.length).fill(-1),
    todo = [from]
  prev[from] = from
  for (const a of todo) {
    if (a === to) break
    for (const b of g[a])
      if (prev[b] < 0) {
        prev[b] = a
        todo.push(b)
      }
  }
  if (prev[to] < 0) throw Error('Getrennte Gebäudeteile')
  const ids = [to]
  for (let i = to; i !== from;) ids.push((i = prev[i]))
  ids.reverse()
  const choices = ids.slice(1, -1).filter((i) => g[i].length > 2).length
  return { ids, choices }
}

// Reserve a spatial motif before growing branches. Entering a reserved component
// opens it as one unit. This prevents a second random connection bypassing the plan.
function skeleton(p: Profile, seed: number) {
  const { cols: w, rows: h, recent } = p,
    n = w * h,
    cx = Math.floor(w / 2),
    cy = Math.floor(h / 2)
  const rand = stream(seed, 'layout/' + p.id)
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]
  const g: Graph = Array.from({ length: n }, () => [])
  const index = (x: number, y: number) => y * w + x
  const lines = new Set<string>()
  const line = (x: number, y: number, X: number, Y: number) => {
    const step = Math.sign(X - x) + w * Math.sign(Y - y)
    for (let i = index(x, y); i !== index(X, Y); i += step) {
      link(g, i, i + step)
      lines.add(Math.min(i, i + step) + '/' + Math.max(i, i + step))
    }
  }
  const ring = (x: number, y: number, X: number, Y: number) => {
    line(x, y, X, y)
    line(X, y, X, Y)
    line(x, Y, X, Y)
    line(x, y, x, Y)
  }
  switch (p.motif) {
    case 'ring':
      ring(cx - 1, cy - 1, cx + 1, cy + 1)
      break
    case 'wings':
      line(1, 2, cx, 2)
      line(cx - 1, h - 3, w - 2, h - 3)
      break
    case 'nested':
      ring(cx - 2, cy - 2, cx + 2, cy + 2)
      ring(cx - 1, cy - 1, cx, cy)
      break
    case 'hall':
      line(w - 1, 1, w - 1, h - 2)
      line(w - 3, cy, w - 1, cy)
      break
    case 'twin':
      line(2, 1, 2, h - 3)
      line(w - 3, 2, w - 3, h - 2)
      break
    case 'bridge':
      ring(cx - 3, cy - 1, cx + 2, cy + 1)
      line(cx - 1, cy - 1, cx - 1, cy + 1)
      break
    case 'bend':
      line(cx - 4, cy, cx + 1, cy)
      line(cx + 1, cy, cx + 1, cy + 3)
      break
    case 'core':
      ring(cx - 2, cy - 2, cx + 2, cy + 2)
      line(cx, cy - 2, cx, cy + 2)
      break
    case 'chain':
      ring(cx - 4, cy - 3, cx, cy)
      ring(cx, cy, cx + 4, cy + 3)
      break
  }
  const spawn = index(rand() < 0.5 ? 0 : 1, h - 1),
    goal = index(w - 1 - Math.floor(rand() * 2), 0)
  const neighbours = g.map((_, i) =>
    [i - 1, i + 1, i - w, i + w].filter(
      (j) => j >= 0 && j < n && (Math.abs(j - i) === w || Math.floor(j / w) === Math.floor(i / w))
    )
  )
  const seen = new Set<number>(),
    active: number[] = []
  function open(i: number) {
    if (seen.has(i)) return
    seen.add(i)
    active.push(i)
    for (const j of g[i]) open(j)
  }
  open(spawn)
  while (active.length) {
    const idx = rand() < recent ? active.length - 1 : Math.floor(rand() * active.length)
    const a = active[idx],
      options = neighbours[a].filter((j) => !seen.has(j))
    if (!options.length) {
      active.splice(idx, 1)
      continue
    }
    const b = pick(options)
    link(g, a, b)
    open(b)
  }
  let best = path(g, spawn, goal)
  const target = p.length / (p.cell * 0.705)
  if (best.ids.length < target * 0.72) throw Error('Rohbau zu kurz')
  const keyRoom = best.ids[Math.floor(best.ids.length * 0.51)]
  const candidates: Edge[] = []
  for (let i = 0; i < n; i++) for (const j of neighbours[i]) if (j > i && !g[i].includes(j)) candidates.push([i, j])
  const cycles = g.reduce((sum, e) => sum + e.length, 0) / 2 - n + 1
  const extra = []
  for (let k = cycles; k < p.loops; k++) {
    let winner = -1,
      lowest = Infinity
    for (let attempt = 0; attempt < Math.min(candidates.length, 22); attempt++) {
      const i = Math.floor(rand() * candidates.length)
      const [a, b] = candidates[i]
      if (g[a].length > 2 && g[b].length > 2) continue
      link(g, a, b)
      const next = path(g, spawn, goal)
      g[a].pop()
      g[b].pop()
      if (next.ids.length < target * 0.72 || !next.ids.includes(keyRoom)) continue
      const gain = best.ids.length - next.ids.length
      const cost =
        Math.abs(next.ids.length - target) * 0.8 +
        Math.abs(next.choices - p.branches) * 1.6 +
        (g[a].length === 1 || g[b].length === 1 ? 0 : 1.2) -
        (gain > 0 ? 0.6 : 0) +
        rand() * 0.45
      if (cost < lowest) {
        lowest = cost
        winner = i
      }
    }
    if (winner < 0) throw Error('Kein zulässiger Durchbruch')
    const [a, b] = candidates.splice(winner, 1)[0]
    link(g, a, b)
    const next = path(g, spawn, goal)
    extra.push({ a, b, savedSteps: best.ids.length - next.ids.length, branches: next.choices })
    best = next
  }
  if (best.ids.length > target * 1.35 || best.choices < p.branches * 0.52)
    throw Error('Rohbau außerhalb des Suchkorridors')
  return { g, spawn, goal, lines, keyRoom, best, extra }
}

// A floor-to-ceiling link still exists in the graph and in the visibility
// system, but has no physical wall on either side of the opening.
function reveals(portal: Portal, cell: number): Wall[] {
  const { w, d, x, z } = portal
  const span = Math.max(w, d)
  if (span === cell) return []
  const vertical = d > w
  const length = (cell - span) / 2
  return [-1, 1].map((sign) => {
    const offset = sign * (cell + span) / 4
    return {
      id: (vertical ? 'v' : 'h') + x + '-' + z + '/' + sign,
      surface: 'solid',
      x: vertical ? x : x + offset,
      z: vertical ? z + offset : z,
      w: vertical ? w : length,
      d: vertical ? length : d,
    }
  })
}

// Widen after fitting. Re-running the support ranking with smaller wall
// fragments would relocate freestanding furniture even when it fits as-is.
export function widenAirport(level: CampaignLevel, free: ReadonlySet<string>) {
  const { rooms, portals } = level.campaign
  const changes = new Map<string, Wall[]>()
  for (const p of portals) {
    if (!free.has(p.a + '/' + p.b)) continue
    const a = rooms[p.a], b = rooms[p.b]
    // Keep a visible threshold at decisions. Join adjacent passage bays
    // completely, especially along the glazing and around the apron corner.
    const open = p.x === level.width - a.w / 2 ||
      (Math.max(p.w, p.d) >= 6 && a.zone === 'passage' && b.zone === 'passage')
    const old = reveals(p, a.w)
    p[p.w > p.d ? 'w' : 'd'] = open ? a.w : 8.6
    p.height = open ? level.ceiling : 6.55
    const sides = reveals(p, a.w)
    for (const [i, wall] of old.entries()) changes.set(wall.id, sides[i] ? [sides[i]] : [])
  }
  level.walls = level.walls.flatMap((w) => changes.get(w.id) ?? [w])
}

export function layout(p: Profile, seed: number, free?: ReadonlySet<string>) {
  const { cols: w, rows: h, cell: c, theme, slot } = p
  const { g, spawn, goal, lines, keyRoom, best, extra } = skeleton(p, seed)
  const features = new Set([keyRoom])
  if (p.motif === 'ring') features.add(Math.floor(h / 2) * w + Math.floor(w / 2))
  for (const t of [0.22, 0.79]) {
    const i = best.ids[Math.floor(best.ids.length * t)]
    if (p.theme !== 'office' || slot > 1) features.add(i)
  }
  const hall = new Set<number>()
  const reserved = new Set<number>()
  const full = new Set<string>()
  if (theme === 'airport' && free) {
    for (const key of free) for (const i of key.split('/')) reserved.add(Number(i))
    for (const key of airportHall(p, seed, g, best.ids, features, lines, reserved)) {
      full.add(key)
      for (const i of key.split('/')) hall.add(Number(i))
    }
    // If neither the hall nor a clear passage spans two window bays, reserve
    // one additional opening along the apron before placing its furniture.
    const front = g.flatMap((row, i) => i % w === w - 1 && row.includes(i + w) ? [i] : [])
    if (!front.some((i) => full.has(i + '/' + (i + w)) || free.has(i + '/' + (i + w)))) {
      const start = front.find((i) => [i, i + w].every((r) =>
        !reserved.has(r) && !features.has(r) && r !== goal && r !== spawn))
      if (start === undefined) throw Error(p.id + ' / keine freie Fensterfront')
      full.add(start + '/' + (start + w))
    }
  }
  const rooms: Room[] = g.map((e, id) => {
    const zone =
      id === spawn
        ? 'start'
        : id === goal
          ? 'exit'
          : features.has(id)
            ? 'feature'
            : e.length >= 3
              ? 'junction'
              : e.length === 1
                ? 'alcove'
                : 'passage'
    return {
      id,
      x: ((id % w) + 0.5) * c,
      z: (Math.floor(id / w) + 0.5) * c,
      w: c,
      d: c,
      zone,
      ...(features.has(id) ? { landmark: p.feature } : {}),
    }
  })
  const walls: Wall[] = [],
    portals: Portal[] = []
  const side = (a: number, b: number, x: number, z: number, vertical: boolean, outside = false) => {
    const id = vertical ? 'v' + x + '-' + z : 'h' + x + '-' + z
    const box = (offset: number, len: number) => ({
      x: x + (vertical ? 0 : offset),
      z: z + (vertical ? offset : 0),
      w: vertical ? 0.2 : len,
      d: vertical ? len : 0.2,
    })
    const rand = stream(seed, 'architecture/' + id)
    const vision =
      theme === 'office' && slot === 3 && !outside && (features.has(a) || features.has(b) || rand() < 0.11)
    const window = outside && vertical && ((x === 0 && theme === 'office') || (x === w * c && theme === 'airport'))
    if (!outside && g[a].includes(b)) {
      const key = a + '/' + b
      const span = full.has(key) ? c : lines.has(key) || rand() < 0.24 ? p.wide : p.narrow
      const height = span === c ? p.ceiling : theme === 'airport' ? 5.3 : theme === 'tunnels' ? 2.54 : 2.46
      const portal = { a, b, ...box(0, span), height }
      portals.push(portal)
      walls.push(...reveals(portal, c))
    } else walls.push({ id, surface: window ? 'window' : vision ? 'glass' : 'solid', ...box(0, c) })
  }
  for (const { id: i, x, z } of rooms) {
    if (i % w === 0) side(-1, i, 0, z, true, true)
    if (i < w) side(-1, i, x, 0, false, true)
    side(i, i + 1, x + c / 2, z, true, i % w === w - 1)
    side(i, i + w, x, z + c / 2, false, i >= w * (h - 1))
  }
  const a = rooms[spawn],
    b = rooms[best.ids[1]],
    exit = pose(rooms[goal].x, 1.1)
  for (const s of [-1, 1])
    walls.push({ id: 'jamb/' + s, x: exit.x + s * 1.31, z: 0.625, w: 0.2, d: 1.25, surface: 'upright' })
  const level: CampaignLevel = {
    id: theme,
    name: p.name,
    time: p.time,
    seed,
    version: 1,
    width: w * c,
    depth: h * c,
    ceiling: p.ceiling,
    start: pose(a.x, a.z, Math.atan2(a.x - b.x, a.z - b.z), -0.04),
    exit,
    walls,
    obstacles: [],
    campaign: {
      schema,
      generator,
      id: p.id,
      slot,
      title: p.title,
      difficulty: ['Einstieg', 'Fortgeschritten', 'Anspruchsvoll'][slot - 1] ?? 'Experte',
      inventory: '',
      revision: '',
      rules: 1,
      rooms,
      portals,
      spawn,
      goal,
      instances: [],
      lights: [],
      trigger: { x: exit.x, z: 0.9, w: 2.42, d: 0.4 },
    },
  }
  return { level, extra, hall, reserved }
}
