import type { CampaignLevel } from '../../src/campaign'
import { navigation } from './analyzerNavigation'
import { estimate, sight } from './analyzerObservation'

export { graphStats } from './analyzerGraph'
export { traversable } from './analyzerNavigation'

// No seed regeneration. Both runs use the exact exported coordinates and
// attachment graph. Only furniture colliders are absent in the first pass.
export function analyze(level: CampaignLevel) {
  const { report: raw } = navigation(level, false)
  const { report, graph, crossings } = navigation(level, true)
  const { rooms, portals } = level.campaign
  const passages = report.passages.map((passage) => {
    const polyline = passage.rooms.flatMap((id, i) => {
      const { x, z } = rooms[id]
      return i < passage.edges.length ? [{ x, z }, crossings[passage.edges[i]]] : [{ x, z }]
    })
    return { ...passage, polyline }
  })
  const delta = {
    length: report.length - raw.length,
    branches: report.branches - raw.branches,
    turns: report.turns - raw.turns,
    longestStraight: report.longestStraight - raw.longestStraight,
    lostPortals: raw.edges.filter((edge) => !report.edges.includes(edge)),
    gainedPortals: report.edges.filter((edge) => !raw.edges.includes(edge)),
    changedCrossings: portals.flatMap((gate, index) => {
      const at = (route: typeof report.route) =>
        route.find((p) => Math.abs(p.x - gate.x) <= gate.w / 2 && Math.abs(p.z - gate.z) <= gate.d / 2)
      const before = at(raw.route),
        after = at(report.route)
      return before && after && (before.x !== after.x || before.z !== after.z) ? [{ index, before, after }] : []
    }),
  }
  return {
    ...report,
    passages,
    raw,
    delta,
    sight: sight(level, graph, report.junctions, report.rooms),
    simulations: estimate(level, graph, report.length),
  }
}

export type Analysis = ReturnType<typeof analyze>
