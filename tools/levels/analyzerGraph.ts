// Explicit undirected edge identities preserve parallel passages and independent circuits.
export type Edge = [from: number, to: number, meters: number]
type Arc = { to: number; length: number; edge: number }
export type Graph = Arc[][]
export type Walk = { rooms: number[]; edges: number[]; length: number; ambiguous: boolean }

export function network(count: number, edges: Edge[]): Graph {
  const links: Graph = Array.from({ length: count }, () => [])
  edges.forEach(([a, b, length], edge) => {
    if (!links[a] || !links[b] || !Number.isFinite(length) || length <= 0)
      throw Error('Ungültige Kante ' + edge + ' (' + a + ' → ' + b + ')')
    links[a].push({ to: b, length, edge })
    links[b].push({ to: a, length, edge })
  })
  return links
}

// Positive edge weights. Equal costs keep the first predecessor in stable node order.
// A blocked connection is excluded in *both* directions, including all its samples.
export function shortest(
  graph: Graph,
  start: number,
  goals: number[],
  block = -1,
  group?: number[],
  points?: { x: number; z: number }[]
): Walk | null {
  const dist = new Float64Array(graph.length).fill(Infinity)
  const via = new Int32Array(graph.length)
  const previous = new Int32Array(graph.length)
  const ambiguous = new Uint8Array(graph.length)
  // An extra collinear sample on the same line is not a second physical route.
  const lastBend = (a: number, b: number) => {
    while (points && a !== start) {
      const p = points[previous[a]],
        q = points[a],
        r = points[b]
      const x = q.x - p.x,
        z = q.z - p.z,
        u = r.x - q.x,
        v = r.z - q.z
      if (x * u + z * v <= 0 || Math.abs(x * v - z * u) > 1e-8) break
      a = previous[a]
    }
    return a
  }
  const heap: number[] = []
  const queued = new Int32Array(graph.length).fill(-1)
  const before = (a: number, b: number) => dist[a] < dist[b] || (dist[a] === dist[b] && a < b)
  const put = (at: number, node: number) => {
    heap[at] = node
    queued[node] = at
  }
  dist[start] = 0
  put(0, start)
  let goal = -1
  const tolerance = 1e-8
  while (heap.length) {
    const node = heap[0]
    const last = heap.pop()!
    if (heap.length) {
      let i = 0
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1
        if (c + 1 < heap.length && before(heap[c + 1], heap[c])) c++
        if (!before(heap[c], last)) break
        put(i, heap[c])
        i = c
      }
      put(i, last)
    }
    if (goal >= 0 && dist[node] > dist[goal] + tolerance) break
    if (goals.includes(node)) {
      if (goal >= 0) ambiguous[goal] = 1
      else goal = node
      if (goals.length === 1) break
      continue
    }
    for (const { to, edge, length } of graph[node]) {
      if (block >= 0 && (group ? group[to] : edge) === block) continue
      const d = dist[node] + length
      if (d >= dist[to] - tolerance) {
        if (
          Math.abs(d - dist[to]) <= tolerance &&
          (!points || ambiguous[node] || lastBend(previous[to], to) !== lastBend(node, to))
        )
          ambiguous[to] = 1
        continue
      }
      previous[to] = node
      via[to] = edge
      dist[to] = d
      ambiguous[to] = ambiguous[node]
      let i = queued[to] < 0 ? heap.length : queued[to]
      while (i && before(to, heap[(i - 1) >> 1])) {
        put(i, heap[(i - 1) >> 1])
        i = (i - 1) >> 1
      }
      put(i, to)
    }
  }
  if (goal === -1) return null
  const rooms = [goal],
    edges: number[] = []
  for (let at = goal; at !== start; at = previous[at]) {
    edges.push(via[at])
    rooms.push(previous[at])
  }
  return { length: dist[goal], ambiguous: !!ambiguous[goal], rooms: rooms.reverse(), edges: edges.reverse() }
}

export function connectivity(graph: Graph, start: number) {
  const visited = new Uint8Array(graph.length)
  function flood(index: number) {
    const queue = [index]
    visited[index] = 1
    for (const at of queue)
      for (const { to } of graph[at])
        if (!visited[to]) {
          visited[to] = 1
          queue.push(to)
        }
    return queue.length
  }
  const reachable = flood(start)
  let components = 1
  for (let i = 0; i < graph.length; i++)
    if (!visited[i]) {
      flood(i)
      components++
    }
  return { components, reachable }
}

function branchesOf(graph: Graph, start: number, goal: number, rooms: number[]) {
  const junctions: number[] = [],
    ends: number[] = []
  graph.forEach((arcs, i) => {
    if (arcs.length >= 3) junctions.push(i)
    if (arcs.length === 1 && i !== start && i !== goal) ends.push(i)
  })
  const decisions = rooms.slice(1, -1).filter((i) => graph[i].length >= 3)
  return { junctions, decisions, branches: decisions.length, ends, deadEnds: ends.length }
}

// Preserve every crossed room and portal, but fold forced degree-two runs into
// a single weighted passage. Start and goal always survive the contraction.
function compress(graph: Graph, start: number, goal: number) {
  const used = new Set<number>()
  const passages: Omit<Walk, 'ambiguous'>[] = []
  const retained = (v: number) => v === start || v === goal || graph[v].length !== 2
  for (let i = 0; i < graph.length; i++)
    if (retained(i)) {
      for (const first of graph[i]) {
        if (used.has(first.edge)) continue
        const rooms = [i],
          edges: number[] = []
        let step = first
        let length = 0
        for (;;) {
          used.add(step.edge)
          rooms.push(step.to)
          edges.push(step.edge)
          length += step.length
          if (retained(step.to)) break
          const pair = graph[step.to]
          step = pair[0].edge === step.edge ? pair[1] : pair[0]
        }
        passages.push({ rooms, edges, length })
      }
    }
  return passages
}

// Strip leaves back to the cycle core or a start/goal terminal. For a nested
// branch report depth to its first junction and to its attachment independently.
function depths(graph: Graph, ends: number[], start: number, goal: number) {
  const queue = [...ends]
  const remaining = graph.map((adj) => adj.length)
  const parent = new Map<number, Arc>()
  for (const v of queue) {
    const arc = graph[v].find(({ to }) => !parent.has(to))!
    parent.set(v, arc)
    if (--remaining[arc.to] === 1 && arc.to !== start && arc.to !== goal) queue.push(arc.to)
  }
  return ends.map((end) => {
    let v = end,
      depth = 0,
      toCore = 0,
      forks = 0
    while (parent.has(v)) {
      const arc = parent.get(v)!
      toCore += arc.length
      if (!forks) depth += arc.length
      v = arc.to
      if (graph[v].length > 2 && parent.has(v)) forks++
    }
    return { end, depth, returnCost: 2 * depth, forks, toCore, core: v }
  })
}

export function measure(graph: Graph, walk: Walk, avoiding: (edge: number) => number | null) {
  const start = walk.rooms[0],
    goal = walk.rooms.at(-1)!
  const { components, reachable } = connectivity(graph, start)
  if (components !== 1) throw Error('Wegenetz getrennt, Komponenten ' + components)
  const branches = branchesOf(graph, start, goal, walk.rooms)
  const edgeCount = graph.reduce((n, v) => n + v.length, 0) / 2
  const alternatives = walk.edges.map((edge) => {
    const length = avoiding(edge)
    return { edge, length, extra: length === null ? null : Math.max(0, length - walk.length) }
  })
  const mandatory = alternatives.filter((entry) => entry.length === null).map((entry) => entry.edge)
  const passages = compress(graph, start, goal)
  return {
    ...walk,
    ...branches,
    components,
    reachable,
    nodes: graph.length,
    edgeCount,
    cycles: edgeCount - graph.length + components,
    branchesPer100m: walk.length > 0 ? (branches.branches * 100) / walk.length : null,
    alternatives,
    mandatory,
    replaceable: alternatives.length ? 1 - mandatory.length / alternatives.length : null,
    passages,
    depths: depths(graph, branches.ends, start, goal),
  }
}

export function graphStats(count: number, edges: Edge[], start: number, goal: number) {
  const graph = network(count, edges)
  const walk = shortest(graph, start, [goal])
  if (!walk) throw Error('Ziel unerreichbar')
  return measure(graph, walk, (edge) => shortest(graph, start, [goal], edge)?.length ?? null)
}
