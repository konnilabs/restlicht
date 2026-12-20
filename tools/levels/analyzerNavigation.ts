import { sweepClear } from '@engine/geometry'
export { entry } from '@engine/geometry'
import { EXIT_HALF_WIDTH, RADIUS, eyeHeight } from '../../src/sim'
import type { CampaignLevel, Point, Room } from '../../src/campaign'
import type { Rect } from '../../src/types'
import { connectivity, measure, network, shortest, type Edge, type Graph } from './analyzerGraph'

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const EPS = 1e-8
const bodyHeight = (duck: boolean) => eyeHeight(+duck) + 0.18
const MAX_SPACING = 0.55
const INSET = 0.04

export function traversable(a: Point, b: Point, solids: Rect[], radius = RADIUS) {
  return sweepClear(a, b, solids, radius)
}

function contains(r: Room, p: Point) {
  return Math.abs(p.x - r.x) <= r.w / 2 + EPS && Math.abs(p.z - r.z) <= r.d / 2 + EPS
}

function span(p: Point, horizontal: boolean, half: number) {
  if (half < RADIUS - EPS) return []
  const far = Math.max(0, half - RADIUS - INSET)
  const count = Math.ceil(far / MAX_SPACING)
  const samples = [{ x: p.x, z: p.z }]
  for (let i = 1; i <= count; i++)
    for (const sign of [-1, 1]) {
      const t = (sign * i * far) / count
      samples.push({ x: p.x + (horizontal ? t : 0), z: p.z + (horizontal ? 0 : t) })
    }
  return samples
}

function directionChanges(route: Point[]) {
  let dx = 0,
    dz = 0,
    straight = 0,
    longestStraight = 0,
    turns = 0
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i],
      length = distance(a, b)
    if (length < EPS) continue
    const x = (b.x - a.x) / length,
      z = (b.z - a.z) / length
    if (straight && dx * x + dz * z < 1 - EPS) {
      turns++
      straight = 0
    }
    straight += length
    longestStraight = Math.max(longestStraight, straight)
    dx = x
    dz = z
  }
  return { turns, longestStraight }
}

export function navigation(level: CampaignLevel, furnished: boolean) {
  const { start, exit, campaign, walls } = level
  const { goal, spawn, rooms, portals, trigger } = campaign
  const low = level.lowCeilings ?? []
  const solids = [...walls, ...low.filter((r) => r.clearance + EPS < bodyHeight(true))]
  const overhead = low.filter((r) => r.clearance + EPS < bodyHeight(false))
  const colliders: Rect[] = furnished ? [...solids, ...level.obstacles] : solids
  function fail(rule: string, id: string | number, p: Point): never {
    throw Error(
      campaign.id +
        ' / ' +
        (furnished ? 'Einrichtung' : 'Rohbau') +
        ' / ' +
        rule +
        ' / ' +
        id +
        ' (' +
        p.x +
        ', ' +
        p.z +
        ')'
    )
  }
  if (
    !rooms[spawn] ||
    !contains(rooms[spawn], start) ||
    !traversable(start, start, colliders) ||
    !traversable(start, start, overhead) ||
    level.ceiling < bodyHeight(false) - EPS
  )
    fail('Spawn versperrt', spawn, start)
  if (
    !rooms[goal] ||
    !contains(rooms[goal], exit) ||
    Math.abs(trigger.x - exit.x) > EPS ||
    Math.abs(trigger.z + trigger.d / 2 - exit.z) > EPS ||
    trigger.d <= 0 ||
    Math.abs(trigger.w / 2 - EXIT_HALF_WIDTH) > EPS
  )
    fail('Zielvolumen ungültig', goal, exit)
  rooms.forEach((room, i) => {
    if (room.id !== i || room.w <= 0 || room.d <= 0 || !traversable(room, room, colliders))
      fail('Ungültiger oder versperrter Pflichtbereich', i, room)
  })
  const points: Point[] = rooms.map(({ x, z }) => ({ x, z }))
  const gate = points.map(() => -1)
  const roomNodes: number[][] = rooms.map(({ id }) => [id])
  const append = (p: Point, edge = -1) => {
    gate.push(edge)
    return points.push({ x: p.x, z: p.z }) - 1
  }
  const source = distance(start, rooms[spawn]) < EPS ? spawn : append(start)
  if (source !== spawn) roomNodes[spawn].push(source)

  // A structural edge needs a shared, actually traversable point. The two
  // centre-to-crossing sweeps also certify the route used by the search agents.
  const structural: Edge[] = []
  const crossings: Point[] = []
  portals.forEach((p, index) => {
    const { a, b } = p
    if (a === b || !rooms[a] || !rooms[b] || !contains(rooms[a], p) || !contains(rooms[b], p))
      fail('Ungültiger Raumanschluss', index, p)
    let best = Infinity
    for (const sample of span(p, p.w >= p.d, Math.max(p.w, p.d) / 2)) {
      if (!contains(rooms[a], sample) || !contains(rooms[b], sample) || !traversable(sample, sample, colliders))
        continue
      const node = append(sample, index)
      roomNodes[a].push(node)
      roomNodes[b].push(node)
      const via = distance(rooms[a], sample) + distance(sample, rooms[b])
      if (via < best && traversable(rooms[a], sample, colliders) && traversable(sample, rooms[b], colliders)) {
        best = via
        crossings[index] = sample
      }
    }
    if (best === Infinity) fail('Durchgang oder Pflichtachse gesperrt', index, p)
    structural.push([a, b, best])
  })
  const destinations: number[] = []
  for (const p of span(exit, true, EXIT_HALF_WIDTH)) {
    if (!traversable(p, { x: p.x, z: p.z - Math.min(0.1, trigger.d) }, colliders)) continue
    if (distance(p, start) < EPS && spawn === goal) {
      destinations.push(source)
      continue
    }
    const node = append(p)
    roomNodes[goal].push(node)
    destinations.push(node)
  }
  const edges: Edge[] = [],
    owner: number[] = []
  for (const room of rooms) {
    const nodes = roomNodes[room.id]
    const nearby = colliders.filter(
      (r) =>
        Math.abs(r.x - room.x) <= (r.w + room.w) / 2 + RADIUS &&
        Math.abs(r.z - room.z) <= (r.d + room.d) / 2 + RADIUS
    )
    for (let j = 1; j < nodes.length; j++)
      for (let i = 0; i < j; i++) {
        const from = nodes[i],
          to = nodes[j]
        if (gate[from] >= 0 && gate[from] === gate[to]) continue
        const a = points[from],
          b = points[to]
        if (room.id === goal && destinations.includes(to) && a.z <= b.z + EPS) continue
        if (!traversable(a, b, nearby)) continue
        const length = distance(a, b)
        if (length <= EPS) continue
        edges.push([from, to, length])
        owner.push(room.id)
      }
  }
  const physical = network(points.length, edges)
  const path = shortest(physical, source, destinations, -1, undefined, points)
  if (!path) fail('Zieleintritt versperrt', goal, exit)
  const visited = [spawn],
    crossed: number[] = []
  path.edges.forEach((edge, i) => {
    if (owner[edge] !== visited.at(-1)) {
      crossed.push(gate[path.rooms[i]])
      visited.push(owner[edge])
    }
  })
  const graph: Graph = network(rooms.length, structural)
  if (connectivity(graph, spawn).reachable < rooms.length) {
    const disconnected = rooms.find((r) => !shortest(graph, spawn, [r.id]))!
    fail('Pflichtbereich unerreichbar', disconnected.id, disconnected)
  }
  const stats = measure(graph, { ...path, rooms: visited, edges: crossed }, (edge) => {
    if (!shortest(graph, spawn, [goal], edge)) return null
    return shortest(physical, source, destinations, edge, gate)?.length ?? null
  })
  const route = path.rooms.map((i) => points[i])
  const duckSegments: number[] = []
  for (let i = 1; i < route.length; i++) {
    if (!traversable(route[i - 1], route[i], overhead)) duckSegments.push(i - 1)
  }
  const direct = distance(start, exit)
  const forcedTurns = visited
    .slice(1, -1)
    .filter(
      (room, i) =>
        graph[room].length === 2 &&
        directionChanges([crossings[crossed[i]], rooms[room], crossings[crossed[i + 1]]]).turns > 0
    ).length
  const report = {
    ...stats,
    ...directionChanges(route),
    route,
    forcedTurns,
    duckSegments,
    direct,
    detour: direct < EPS ? null : path.length / direct,
    spawnClear: true,
    goalClear: true,
    navigation: {
      nodes: points.length,
      edges: edges.length,
      maxSampleSpacing: MAX_SPACING,
      edgeInsetBeyondRadius: INSET,
      radius: RADIUS,
      standingHeight: bodyHeight(false),
      crouchedHeight: bodyHeight(true),
      algorithm: 'Dijkstra / Portal-Sichtgraph',
    },
  }
  return { report, graph, crossings }
}
