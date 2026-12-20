import { describe, expect, it } from 'vitest'
import { graphStats, type Edge } from '../tools/levels/analyzerGraph'

describe('Wegenetz', () => {
  it('misst alle drei 15 × 9-Referenzgrundrisse aus offenen Ost- und Südkanten', () => {
    const rows = [
      '332323111303130',
      '221001112121212',
      '031121121231030',
      '301211230023102',
      '231222232302132',
      '221223001021222',
      '112101231131002',
      '321230121211122',
      '011011110111110',
    ]
    const edges: Edge[] = []
    ;[...rows.join('')].forEach((bits, i) => {
      if (+bits & 1) edges.push([i, i + 1, 1])
      if (+bits & 2) edges.push([i, i + 15, 1])
    })
    const base = graphStats(135, edges, 120, 14)
    expect(base).toMatchObject({ reachable: 135, length: 46, branches: 6, cycles: 0, deadEnds: 18 })
    for (const [a, b] of [
      [87, 72],
      [46, 47],
      [111, 110],
      [45, 30],
      [34, 19],
      [98, 113],
    ])
      edges.push([a, b, 1])
    const six = graphStats(135, edges, 120, 14)
    expect(six).toMatchObject({ reachable: 135, length: 46, branches: 12, cycles: 6, deadEnds: 12 })
    expect(six.rooms).toEqual(base.rooms)
    edges.push([108, 109, 1])
    expect(graphStats(135, edges, 120, 14)).toMatchObject({
      reachable: 135,
      length: 28,
      branches: 8,
      cycles: 7,
      deadEnds: 12,
    })
  })

  it('gewichtet statt Kanten zu zählen und trennt parallele Verbindungen', () => {
    const result = graphStats(
      5,
      [
        [0, 1, 2],
        [1, 4, 8],
        [0, 2, 3],
        [2, 3, 3],
        [3, 4, 3],
      ],
      0,
      4
    )
    expect(result).toMatchObject({ length: 9, branches: 0, cycles: 1, rooms: [0, 2, 3, 4], replaceable: 1 })
    expect(result.alternatives.map((e) => e.extra)).toEqual([1, 1, 1])
    expect(result.passages.map((s) => s.length)).toEqual([10, 9])
    const pair = graphStats(
      2,
      [
        [0, 1, 2],
        [0, 1, 2],
      ],
      0,
      1
    )
    expect(pair).toMatchObject({ length: 2, ambiguous: true, edges: [0], cycles: 1, replaceable: 1 })
  })

  it('zählt den Knick ohne Wahl und erhält den einseitig angebundenen Ring', () => {
    const edges: Edge[] = [
      [0, 1, 3],
      [1, 2, 5],
    ]
    expect(graphStats(3, edges, 0, 2)).toMatchObject({ branches: 0, passages: [{ length: 8 }] })
    edges.push([1, 3, 1], [3, 4, 3], [4, 1, 4])
    const ring = graphStats(5, edges, 0, 2)
    expect(ring).toMatchObject({ cycles: 1, branches: 1, replaceable: 0, mandatory: [0, 1] })
    expect(ring.passages.at(-1)).toMatchObject({ length: 8, rooms: [1, 3, 4, 1] })
  })

  it('unterscheidet Umkehrkosten und Tiefe verschachtelter Seitenäste', () => {
    const result = graphStats(
      7,
      [
        [0, 1, 1],
        [1, 2, 1],
        [1, 3, 2],
        [3, 4, 5],
        [3, 5, 3],
        [5, 6, 6],
      ],
      0,
      2
    )
    expect(result.depths).toEqual([
      { end: 4, depth: 5, returnCost: 10, toCore: 7, core: 1, forks: 1 },
      { end: 6, depth: 9, returnCost: 18, toCore: 11, core: 1, forks: 1 },
    ])
  })
})
