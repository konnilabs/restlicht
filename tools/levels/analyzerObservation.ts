import type { CampaignLevel, Point } from '../../src/campaign'
import type { Rect } from '../../src/types'
import { eyeHeight } from '../../src/sim'
import { Lighting, campaignLamps } from '../../src/light'
import { models } from '../../public/assets/models/manifest.json'
import type { Graph } from './analyzerGraph'
import { distance, entry } from './analyzerNavigation'

// Independent per solver, seed and run. The two walkers know only local
// connections, times they visited them and their previous heading.
function rng(seed: number, run: number, straight: boolean) {
  let s = (seed ^ (straight ? 0x3c6090ab : 0x1065ea98) ^ Math.imul(0x9e3779b1, run + 1)) >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function distribution(values: number[]) {
  if (!values.length) return null
  values.sort((a, b) => a - b)
  const q = (fraction: number) => {
    const i = (values.length - 1) * fraction
    const a = Math.floor(i)
    return values[a] + (i - a) * (values[Math.ceil(i)] - values[a])
  }
  return { median: q(0.5), p25: q(0.25), p75: q(0.75), iqr: q(0.75) - q(0.25) }
}

export function estimate(level: CampaignLevel, graph: Graph, optimal: number) {
  const { rooms, spawn, goal, portals } = level.campaign
  const limit = 6 * portals.length + 1
  const runs = 24
  return [false, true].map((straight) => {
    const excess: number[] = [],
      revisits: number[] = []
    for (let run = 0; run < runs; run++) {
      const rand = rng(level.seed, run, straight)
      const visits = new Uint16Array(graph.length),
        uses = new Uint16Array(portals.length)
      let at = spawn,
        last = -1,
        length = distance(level.start, rooms[spawn]),
        repeated = 0
      visits[at] = 1
      for (let step = 0; step < limit && at !== goal; step++) {
        const links = graph[at]
        let best = Infinity,
          chosen = links[0]
        for (const arc of links) {
          const { to, edge } = arc
          if (links.length > 1 && to === last) continue
          const forward =
            straight &&
            last !== -1 &&
            ((rooms[last].x === rooms[at].x && rooms[to].x === rooms[at].x) ||
              (rooms[last].z === rooms[at].z && rooms[to].z === rooms[at].z))
          const cost = uses[edge] * 2 + (visits[to] ? 0.85 : 0) + rand() - (forward ? 1.15 : 0)
          if (cost < best) {
            best = cost
            chosen = arc
          }
        }
        uses[chosen.edge]++
        length += chosen.length
        last = at
        at = chosen.to
        if (visits[at]++) repeated++
      }
      if (at === goal) {
        revisits.push(repeated)
        excess.push(length + distance(rooms[goal], level.exit) - optimal)
      }
    }
    return {
      strategy: straight ? 'Geradeauspräferenz' : 'Unbekannte Wege',
      estimate: true,
      runs,
      limit,
      completed: excess.length,
      abortedShare: 1 - excess.length / runs,
      excess: distribution(excess),
      revisits: distribution(revisits),
    }
  })
}

const eye = eyeHeight(0)
const cap = 36
const directions = Array.from({ length: 16 }, (_, i) => ({
  x: cap * Math.cos((Math.PI * i) / 8),
  z: cap * Math.sin((Math.PI * i) / 8),
}))

// Eye-plane AABBs of the actual transformed GLBs. A contact surface below
// the eye (chair, desk) does not hide a distant landmark. Glass stops travel,
// but transmits sight. The aperture of the exit model remains a visible target.
function solids(level: CampaignLevel) {
  const opaque: (Rect & { asset?: string })[] = level.walls.filter(
    (w) => w.surface === 'solid' || w.surface === 'upright'
  )
  for (const low of level.lowCeilings ?? []) if (low.clearance <= eye) opaque.push(low)
  for (const asset of level.campaign.instances) {
    const { model, x, y, z, scale, yaw } = asset
    if (model === 'exit') continue
    const { min, max } = models[model]
    if (y + min[1] * scale > eye || y + max[1] * scale < eye) continue
    const c = Math.cos(yaw) * scale,
      s = Math.sin(yaw) * scale
    const ox = (min[0] + max[0]) / 2,
      oz = (min[2] + max[2]) / 2
    const w = max[0] - min[0],
      d = max[2] - min[2]
    opaque.push({
      x: x + c * ox + s * oz,
      z: z - s * ox + c * oz,
      w: Math.abs(c) * w + Math.abs(s) * d,
      d: Math.abs(s) * w + Math.abs(c) * d,
      // The visible handwheel belongs to the pump landmark it is attached
      // to. It can hide other targets, never its own parent.
      asset: asset.parent ?? asset.id,
    })
  }
  return opaque
}

export function sight(level: CampaignLevel, graph: Graph, junctions: number[], route: number[]) {
  const { portals, rooms, instances } = level.campaign
  const landmarks = rooms
    .filter((r) => r.landmark)
    .map((room) => {
      const landmark = instances.find((a) => a.room === room.id && ['copier', 'counter', 'pump'].includes(a.model))
      return { room: room.id, target: landmark ?? room, asset: landmark?.id }
    })
  const opaque = solids(level)
  const lighting = new Lighting(level, campaignLamps(level.campaign))
  // Relative luminance in linear RGB, sampled at the observed point.
  const light = (p: Point) => {
    const { r, g, b } = lighting.sample(p.x, eye, p.z)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const scores = new Map<Point, number>()
  const samples = junctions.map((room) => {
    const center = rooms[room]
    const adj = graph[room]
    const i = route.indexOf(room)
    // For junctions outside the reference route use a stable incoming branch.
    const arrival = adj.find((arc) => arc.to === route[i - 1]) ?? adj[0]
    const from = portals[arrival.edge]
    const near = opaque.filter(
      (r) => Math.abs(r.x - center.x) <= cap + 2 + r.w / 2 && Math.abs(r.z - center.z) <= cap + 2 + r.d / 2
    )
    const observe = (p: Point) => {
      const inspect = (target: Point, asset?: string) => {
        const d = distance(p, target)
        const blockers = d <= cap ? near : opaque
        const visible = !blockers.some((r) => (!asset || asset !== r.asset) && entry(p, target, r) <= 1)
        if (!scores.has(target)) scores.set(target, light(target))
        const luminance = scores.get(target)!
        const contrast = Math.exp(-((d * (level.id === 'tunnels' ? 0.039 : 0.021)) ** 2))
        return { visible, distance: d, luminance, readableEstimate: visible && luminance * contrast >= 0.1 }
      }
      let longest = 0,
        sum = 0
      for (const dir of directions) {
        const q = { x: p.x + dir.x, z: p.z + dir.z }
        let t = 1
        for (const r of near) t = Math.min(t, entry(p, q, r))
        longest = Math.max(longest, cap * t)
        sum += cap * t
      }
      return {
        x: p.x,
        z: p.z,
        longest,
        mean: sum / directions.length,
        exit: inspect(level.exit),
        landmarks: landmarks.map((l) => ({ room: l.room, ...inspect(l.target, l.asset) })),
        options: adj
          .filter((arc) => arc.edge !== arrival.edge)
          .map((arc) => ({ room: arc.to, ...inspect(rooms[arc.to]) })),
      }
    }
    const t = Math.min(1, 2 / distance(center, from))
    const before = observe({ x: center.x + t * (from.x - center.x), z: center.z + t * (from.z - center.z) })
    return { room, arrival: arrival.to, onRoute: i >= 0, before, at: observe(center) }
  })
  return {
    samples,
    eyeHeight: eye,
    cap,
    rays: directions.length,
    minEstimatedContrast: 0.1,
    meanRange: samples.length ? samples.reduce((sum, s) => sum + s.at.mean, 0) / samples.length : null,
    goalVisible: samples.filter((s) => s.at.exit.visible).length,
    landmarkVisible: samples.filter((s) => s.at.landmarks.some((l) => l.visible)).length,
    landmarkReadableEstimate: samples.filter((s) => s.at.landmarks.some((l) => l.readableEstimate)).length,
    landmarkVisibleBefore: samples.filter((s) => s.before.landmarks.some((l) => l.visible)).length,
    landmarkReadableBeforeEstimate: samples.filter((s) => s.before.landmarks.some((l) => l.readableEstimate)).length,
  }
}
