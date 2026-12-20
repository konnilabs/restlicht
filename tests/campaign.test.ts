import { describe, it, expect } from 'vitest'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { levels } from '../src/levels'
import { airport, office, tunnels } from '../tools/levels/classics'
import { bake, candidate, digest, release, revision, selections, verify } from '../tools/levels/catalog'
import { profiles, stream } from '../tools/levels/layout'
import { metrics } from '../tools/levels/reports'

function snapshot(dir: string) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => [name, digest(readFileSync(join(dir, name), 'utf8'))])
}

describe('Feste Kampagnenkarten', () => {
  it('bewahrt die drei ursprünglichen Spielstände und trennt die Zufallsfolgen', () => {
    expect(levels).toEqual([office(), airport(), tunnels()])
    const a = stream(73, 'layout'),
      b = stream(73, 'layout')
    stream(73, 'light')()
    expect(a()).toBe(b())
    expect(a()).not.toBe(stream(73, 'furniture')())
  })

  it('trennt Spielrevision und reine Darstellungsänderungen', () => {
    const p = profiles[0],
      { level } = candidate(p, selections()[p.id])
    const old = revision(level)
    level.campaign.lights[0].color = 0xff3322
    level.campaign.inventory = 'material update'
    expect(revision(level)).toBe(old)
    level.obstacles[0].x += 0.05
    expect(revision(level)).not.toBe(old)
  })

  it('erzeugt zweimal bytegleich, ersetzt isoliert, prüft jede Route und verwirft den defekten Export', () => {
    const dir = mkdtempSync(join(tmpdir(), 'restlicht-levels-'))
    const one = join(dir, 'a'),
      two = join(dir, 'b')
    try {
      const data = bake(one)
      bake(two)
      expect(snapshot(one)).toEqual(snapshot(two))
      expect(snapshot(one)).toEqual(snapshot(release))
      const expected = JSON.parse(readFileSync('tools/levels/metrics.json', 'utf8'))
      expect(data.length).toBe(profiles.length)
      for (const [i, d] of data.entries()) {
        const { report, level, play } = d
        expect(report.components).toBe(1)
        expect(report.reachable).toBe(level.campaign.rooms.length)
        expect(report.length).toBeCloseTo(expected[i].length, 4)
        expect(play.frames).toBeGreaterThan(200)
        expect(play.length).toBeCloseTo(report.length, -1)
        expect(metrics(d).branches).toBe(expected[i].branches)
        if (profiles[i].slot > 1 && profiles[i].slot <= 3) {
          expect(report.length).toBeGreaterThan(data[i - 1].report.length)
          expect(report.branches).toBeGreaterThan(data[i - 1].report.branches)
          expect(report.cycles).toBeGreaterThan(data[i - 1].report.cycles)
        }
        const raw = readFileSync(join(one, profiles[i].id + '.json'), 'utf8')
        expect(raw).not.toMatch(/"(route|solution|simulations|rejected|decisions|shortest|passages)":/)
      }
      const rest = profiles.slice(1).map((p) => join(one, p.id + '.json'))
      const saved = rest.map((f) => [statSync(f).ino, statSync(f).mtimeMs, digest(readFileSync(f, 'utf8'))])
      const seeds = selections()
      seeds['office-01'] = seeds['office-01'] === 387353 ? 387349 : 387353
      bake(one, seeds, 'office-01')
      expect(rest.map((f) => [statSync(f).ino, statSync(f).mtimeMs, digest(readFileSync(f, 'utf8'))])).toEqual(saved)
      expect(snapshot(one)).not.toEqual(snapshot(two))
      const valid = snapshot(one)
      expect(() =>
        bake(one, seeds, undefined, (stage) => writeFileSync(join(stage, 'tunnels-02.json'), '{}'))
      ).toThrow()
      expect(snapshot(one)).toEqual(valid)
      writeFileSync(join(two, 'office-02.json'), '{}')
      expect(() => verify(two)).toThrow()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 60000)
})
