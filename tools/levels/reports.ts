import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { levels } from '../../src/levels'
import { route } from '../../src/route'
import { RADIUS, SPEED, eyeHeight } from '../../src/sim'
import { canonical, type Checked } from './catalog'
import { inventory } from './assets'
import { plan } from './plan'

export const reports = 'docs/kampagne'
export function metrics({ level: l, report: r }: Checked) {
  return {
    id: l.campaign.id,
    revision: l.campaign.revision,
    seed: l.seed,
    length: r.length,
    rawLength: r.raw.length,
    branches: r.branches,
    cycles: r.cycles,
    deadEnds: r.deadEnds,
    rooms: r.reachable,
    turns: r.forcedTurns,
    replaceable: r.replaceable,
    instances: l.campaign.instances.length,
    lights: l.campaign.lights.length,
    walls: l.walls.length,
    obstacles: l.obstacles.length,
  }
}
export function documentMap(checked: Checked, dir = reports) {
  const { level, report, play } = checked
  const { id, instances, rooms, portals } = level.campaign
  mkdirSync(dir, { recursive: true })
  const base = join(dir, id)
  const architecture = {
    floor: rooms.length,
    ceiling: rooms.length,
    walls: level.walls.length,
    openings: portals.length,
    pipeRun: level.id === 'tunnels' ? rooms.length * 4 : 0,
    colliders: level.walls.length + level.obstacles.length,
  }
  writeFileSync(base + '.svg', plan(level, report))
  writeFileSync(base + '.json', canonical({ metrics: metrics(checked), report, play, architecture, instances }))
}
export function documentAll(checked: Checked[], dir = reports) {
  for (const entry of checked) documentMap(entry, dir)
  const data = checked.map(metrics)
  const classic = levels.map((l) => {
    const points = route(l)
    return {
      id: l.id,
      width: l.width,
      depth: l.depth,
      obstacles: l.obstacles.length,
      walls: l.walls.length,
      driverPath: points.slice(1).reduce((s, b, i) => s + Math.hypot(points[i].x - b.x, points[i].z - b.z), 0),
    }
  })
  const objects = checked.flatMap(({ level }) => level.campaign.instances)
  const roles = [...new Set(objects.map((i) => i.role))].sort().map((role) => {
    const group = objects.filter((i) => i.role === role)
    return {
      role,
      models: [...new Set(group.map((i) => i.model))].sort(),
      instances: group.length,
      blender: group.filter((i) => i.origin === 'blender').length,
    }
  })
  const catalog = inventory()
  writeFileSync(join(dir, 'inventar.json'), canonical({ ...catalog, usedRoles: roles }))
  writeFileSync(
    join(dir, 'kampagne.json'),
    canonical({
      classic,
      radius: RADIUS,
      speed: SPEED,
      standing: eyeHeight(0) + 0.18,
      crouching: eyeHeight(1) + 0.18,
      levels: data,
      roles,
    })
  )
  const lines = [
    '# RESTLICHT · Kartenvergleich',
    '',
    'Die Weglänge ist die kürzeste Strecke im begehbaren Portalnetz. Ein Klick auf eine Karte öffnet den maßstäblichen Plan mit schaltbaren Ebenen. Die JSON-Datei enthält beide Analysen, Laufprotokoll, Sichtproben, Alternativwege und Suchsimulationen.',
    '',
    '| Karte | Seed | Räume | Rohbau → möbliert | Abzweige | Zyklen | Sackgassen | Ersetzbare Kanten | GLBs | Lichtanker | Kollisionen |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...data.map(
      (m) =>
        '| [' +
        m.id +
        '](' +
        m.id +
        '.svg) · [Daten](' +
        m.id +
        '.json) | ' +
        [
          m.seed,
          m.rooms,
          m.rawLength.toFixed(1) + ' → ' + m.length.toFixed(1) + ' m',
          m.branches,
          m.cycles,
          m.deadEnds,
          Math.round((m.replaceable ?? 0) * 100) + ' %',
          m.instances,
          m.lights,
          m.walls + m.obstacles,
        ].join(' | ') +
        ' |'
    ),
    '',
    '## Objektrollen',
    '',
    'Gezählt werden alle potenziell sichtbaren Objektinstanzen des Katalogs, einschließlich der Außenmodelle. Instancing, Abschattung und der momentane Bildausschnitt ändern diesen Bestand nicht. Die parametrische Gebäudehülle und die unsichtbaren Kollisionskörper werden separat erfasst.',
    '',
    '| Rolle | Blender-Modelle | Blender / gesamt |',
    '| --- | --- | ---: |',
    ...roles.map((r) => '| ' + r.role + ' | ' + r.models.join(', ') + ' | ' + r.blender + ' / ' + r.instances + ' |'),
    '',
    'Insgesamt ' +
      roles.length +
      ' Objektrollen und ' +
      objects.length +
      ' Instanzen. Für alle ist ein Blender-Modell verfügbar. Beide Qualitätsstufen verwenden dieselben Dateien. Der [Regelkatalog](inventar.json) enthält alle Modelle, Kontaktpunkte, belegten Materialplätze und zulässigen parametrischen Ausnahmen.',
    '',
    'Die Architektur umfasst ' +
      data.reduce((s, m) => s + m.rooms, 0) +
      ' Boden- und ebenso viele Deckenflächen, ' +
      data.reduce((s, m) => s + m.walls, 0) +
      ' Wandsegmente einschließlich Glas und Zielpfosten, ' +
      checked.reduce((s, c) => s + c.level.campaign.portals.length, 0) +
      ' Verbindungen und ' +
      checked.reduce((s, c) => s + (c.level.id === 'tunnels' ? c.level.campaign.rooms.length * 4 : 0), 0) +
      ' variable Rohrabschnitte im Untergrund. Dazu kommen ' +
      checked.filter((c) => c.level.id === 'office').length +
      ' zusammenhängende Technikdächer mit jeweils zwei Leitungen. ' +
      data.reduce((s, m) => s + m.walls + m.obstacles, 0) +
      ' Rechtecke bilden die Kollisionen.',
    '',
  ]
  writeFileSync(join(dir, 'Vergleich.md'), lines.join('\n'))
}
