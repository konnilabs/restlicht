import type { Profile } from './layout'

type Graph = number[][]
type Edge = [number, number]

// The existing route remains open. Reject shortcuts and disconnected side wings.
function distances(graph: Graph, start: number) {
  const distance = new Int32Array(graph.length).fill(-1)
  distance[start] = 0
  const queue = [start]
  for (const a of queue)
    for (const b of graph[a])
      if (distance[b] === -1) {
        queue.push(b)
        distance[b] = distance[a] + 1
      }
  return distance
}

function fits(graph: Graph, route: readonly number[]) {
  const d = distances(graph, route[0])
  return !d.includes(-1) && d[route[route.length - 1]] === route.length - 1
}

// Reserve a single four-bay hall. Keep the motif, main route, gates and rooms
// with already clear openings intact, trading side links for each new link.
export function airportHall(
  p: Profile,
  seed: number,
  graph: Graph,
  route: readonly number[],
  features: ReadonlySet<number>,
  lines: ReadonlySet<string>,
  protectedRooms: ReadonlySet<number>
) {
  const { cols: w, rows: h, motif } = p
  // Prefer the end of the cross aisle, the inner edge of the second wing,
  // or the apron side of the bridge. These are preferences, not fixed bays.
  const [tx, ty] = motif === 'hall'
    ? [w - 2, h / 2 + 1]
    : motif === 'twin'
      ? [w - 4, h - 2]
      : [w - 1, Math.floor(h / 2) + 1]
  const fixed = new Set([...protectedRooms, ...features, route[0], route[route.length - 1]])
  const main = new Set(route)
  const branches = (g: Graph) => route.filter((i) => g[i].length > 2).length
  const original = branches(graph)
  // Preserve *every* shortest room path, including ties. Once walls and props
  // are present, an equally long room path can be the shorter physical walk.
  const forward = distances(graph, route[0])
  const backward = distances(graph, route[route.length - 1])
  const primary = (a: number, b: number) =>
    Math.min(forward[a] + backward[b], forward[b] + backward[a]) + 1 === route.length - 1
  const sites = []
  for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
    const a = (y - 1) * w + x - 1
    const rooms = [a, a + 1, a + w, a + w + 1]
    if (rooms.some((r) => fixed.has(r))) continue
    const edges: Edge[] = [[a, a + 1], [a, a + w], [a + 1, a + 1 + w], [a + w, a + w + 1]]
    const missing = edges.filter(([u, v]) => !graph[u].includes(v))
    // A route through two bays shows the hall in play without a diagonal shortcut.
    const score = Math.hypot(tx - x, ty - y) + 2 * Math.abs(rooms.filter((i) => main.has(i)).length - 2)
    sites.push({ rooms, edges, missing, score })
  }
  sites.sort((a, b) => a.score - b.score || a.missing.length - b.missing.length)
  for (const { rooms, edges, missing } of sites) {
    const next = graph.map((row) => row.slice())
    for (const [a, b] of missing) {
      next[a].push(b)
      next[b].push(a)
    }
    if (!fits(next, route)) continue
    const reserved = (i: number) => fixed.has(i) || rooms.includes(i) || i % w === w - 1
    let remaining = missing.length
    while (remaining) {
      const excess = branches(next) - original
      const choices = []
      for (const [a, row] of next.entries()) for (const b of row) {
        if (a >= b || reserved(a) || reserved(b) || lines.has(a + '/' + b) || primary(a, b)) continue
        if (row.length === 1 || next[b].length === 1) continue
        // Keep the number of main-route decisions first, then minimize new
        // dead ends (at most two). Seeded tie-breaking avoids a top-left bias.
        const loss = [a, b].filter((i) => main.has(i) && next[i].length === 3).length
        const ends = [a, b].filter((i) => next[i].length === 2).length
        const tie = Math.imul(seed ^ (a * graph.length + b), 0x9e3779b1) >>> 0
        choices.push({ a, b, cost: 3 * Math.abs(excess - loss) + ends, tie })
      }
      choices.sort((a, b) => a.cost - b.cost || a.tie - b.tie)
      const found = choices.some(({ a, b }) => {
        const rowA = next[a],
          rowB = next[b]
        next[a] = rowA.filter((i) => i !== b)
        next[b] = rowB.filter((i) => i !== a)
        if (fits(next, route)) return true
        next[a] = rowA
        next[b] = rowB
        return false
      })
      if (!found) break
      remaining--
    }
    if (remaining) continue
    graph.splice(0, graph.length, ...next)
    return new Set(edges.map(([a, b]) => a + '/' + b))
  }
  throw Error(p.id + ' / keine zusammenhängende Abflughalle ohne Abkürzung')
}
