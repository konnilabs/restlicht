// Node 24, TypeScript (erasable syntax). Generate the public web contract from the
// declaration output that an actual consumer receives, following named re-exports.
import ts from 'typescript'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const release = JSON.parse(readFileSync('engine/release.json', 'utf8')) as {
  version: string
  codename: string
  modules: string[]
}
const check = process.argv.includes('--check')
const directory = 'docs/engine/api'
const guides: Record<string, [string, string, string]> = {
  core: [
    'Simulation und Lebenszyklus',
    'Runtime besitzt die Systemreihenfolge und die feste Simulationsuhr. frame erwartet monotone Millisekunden. Der Tick erhält Sekunden. Standard sind 60 Hz und höchstens fünf Nachholschritte. Systeme vor start in Abhängigkeitsreihenfolge registrieren. control reagiert auch in Pause, action und delta gelten für einen Tick, hold bleibt bis zur Änderung aktiv. consume leert einmalige Eingaben. reset verwirft den Zeitrest und Eingaben. Nach dispose keine neue Sitzung auf derselben Instanz starten.',
    `import { Runtime } from '@engine/core'
const runtime = new Runtime({ hz: 60 })
runtime.add({ id: 'clock', tick: ({ dt }) => console.log(dt) })
runtime.start()
runtime.frame(0)
runtime.frame(17)
runtime.dispose()`,
  ],
  browser: [
    'Bildschleife im Browser',
    'frames registriert genau eine Kette von requestAnimationFrame-Aufrufen als System. Die Runtime startet und stoppt sie. afterPaint lässt den Browser vor teurer Arbeit zeichnen. Bei Abbruch oder Abbau löst das Promise ebenfalls auf. Anschließend den Abbruchstatus prüfen. active ist 0 oder 1.',
    `import { Runtime } from '@engine/core'
import { frames } from '@engine/browser'
const game = new Runtime()
const host = frames(game)
game.add(host)
game.start()
const task = new AbortController()
await host.afterPaint(task.signal)
task.signal.throwIfAborted()
game.dispose()`,
  ],
  assets: [
    'Gemeinsam genutzte Ressourcen',
    'Ein AssetPool lebt für eine App. Der Decoder erhält Beschreibung, AbortSignal und stabile ID. acquire liefert pro Nutzer eine Lease. Erst ready abwarten, Fehler behandeln und jede Lease in finally freigeben. Die letzte Freigabe beendet ausstehende Arbeit oder ruft den Destruktor auf. stats zeigt Einträge, Referenzen und Ladevorgänge. dispose sperrt neue Anfragen.',
    `import { AssetPool } from '@engine/assets'
const pool = new AssetPool({ sample: 'Licht' },
  async (text: string) => new TextEncoder().encode(text), () => {})
const lease = pool.acquire('sample')
try { console.log((await lease.ready).byteLength) }
finally { lease.dispose(); pool.dispose() }`,
  ],
  geometry: [
    'Geometrie und Kollision',
    'Die Bodenebene verwendet x und z in derselben Einheit wie Radius, Breite w und Tiefe d. Rechtecke sind um ihren Mittelpunkt definiert. diskClear prüft einen Standpunkt. entry liefert den ersten Treffer auf dem Segment als Anteil von 0 bis 1 oder Infinity. sweepClear prüft das gesamte Segment mit runden Ecken, auch bei schnellen Bewegungen.',
    `import { diskClear, sweepClear } from '@engine/geometry'
const walls = [{ x: 2, z: 0, w: 0.1, d: 2 }]
const start = { x: 0, z: 0 }
console.log(diskClear(walls, 0, 0, .3))
console.log(sweepClear(start, { x: 4, z: 0 }, walls, .3))`,
  ],
  three: [
    'WebGL-Fläche und GPU-Ressourcen',
    'ThreeSurface verwaltet eine Canvas und den Resize-Listener. resize erhält eine Funktion für die Pixeldichte und optional eine Funktion für die tatsächliche Puffergröße. render erlaubt einen eigenen Postprocessing-Pass. collectResources erfasst geliehene Ressourcen, die disposeTree beim Abbau ausspart. Bei gemeinsamen GLBs gibt der AssetPool diese nach der letzten Nutzung frei. Die App besitzt die Bildschleife.',
    `import { ThreeSurface, disposeTree } from '@engine/three'
import { PerspectiveCamera, Scene } from 'three'
const surface = new ThreeSurface(document.createElement('canvas'))
const scene = new Scene()
surface.resize((_w, _h, dpr) => Math.min(dpr, 2))
surface.render(scene, new PerspectiveCamera())
disposeTree(scene)
surface.dispose()`,
  ],
  xtend: [
    'XTend und Benutzeroberflächen',
    'Nach readyXTend den UI-Baum mit mount verbinden. get gibt die letzte eingereichte Projektion zurück. set führt Teiländerungen zusammen, text aktualisiert ein optionales Textziel. listen delegiert Klicks anhand von data-act und liefert die Abmeldung. stats zählt Publikationen und Abonnements. dispose löst die Bindung und leert das DOM-Ziel. Das Spiel übergibt einfache Zustandsdaten.',
    `import { readyXTend, mount } from '@engine/xtend'
await readyXTend()
const ui = mount(document.createElement('div'), { score: 0 },
  state => ({ type: 'text', text: String(state.score) }), { name: 'points' })
ui.set({ score: 1 })
ui.dispose()`,
  ],
  lighting: [
    'Lichtproben und Qualitätsprofile',
    'Koordinaten in Metern, Licht in linearem RGB. Beim Build erzeugt encodeProbes einen Block für genau ein Raster und eine Inhaltsrevision. ProbeField weist falsche Revisionen oder beschädigte Bytes zurück. sample schreibt in ein vorhandenes Ziel. Bei fehlender Abdeckung liefert es false. lightVisible prüft Wände und Stürze. effectiveQuality bestimmt die wirksame Stufe, renderScale den Skalierungsfaktor. Details in [Lichtberechnung](../lighting.md).',
    `import { ProbeField, encodeProbes, effectiveQuality } from '@engine/lighting'
const grid = { width: 2, height: 2, depth: 2, nx: 1, ny: 1, nz: 1, barriers: [] }
const bytes = encodeProbes(grid, 'r1', new Float32Array([.2,.3,.4]))
const field = new ProbeField(grid, 'r1', bytes)
const rgb = { r: 0, g: 0, b: 0 }
field.sample(1,1,1,rgb)
console.log(rgb, effectiveQuality('Ultra', true, 4096))`,
  ],
  illumination: [
    'Lokale Beleuchtung im Three.js-Renderer',
    'Eine Instanz pro Szene. bind erweitert vor dem ersten Rendern MeshBasicMaterial oder mit pbr=true MeshStandardMaterial. cast markiert deckende Geometrie auf Ebene 29. update nach dem Sichtbarkeitstest und vor Spiegelungen aufrufen. Bei geänderten Objekten die Revision erhöhen, bei bewegtem Licht die aktualisierte Kamera übergeben. Größe 0 deaktiviert den Pass. generation erlaubt es, Spiegelungen nach Lichtwechseln gezielt neu zu zeichnen. Beim Szenenwechsel dispose aufrufen.',
    `import { LocalIllumination } from '@engine/illumination'
import { Mesh, MeshStandardMaterial, BoxGeometry } from 'three'
const effect = new LocalIllumination()
const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
effect.bind(mesh.material, { roughness: .5, metalness: 0, reflectance: .3 }, true)
effect.cast(mesh)
effect.dispose()
mesh.geometry.dispose()
mesh.material.dispose()`,
  ],
  materials: [
    'Oberflächen für Rendering, Audio und Physik',
    'defineMaterials validiert die Katalogversion, IDs, Werte und Einheiten. Die erhaltenen Profile sind unveränderlich. surfaceQuery ermittelt eine Oberfläche an x und z in Metern. Die letzte passende Schicht hat Vorrang. Ein fehlendes Schrittprofil kennzeichnet eine Oberfläche ohne eigenen Schrittklang. Physikwerte haben in 0.2 keine Auswirkung auf Laufzeiten. Siehe [Materialsystem](../materials.md).',
    `import { defineMaterials, surfaceQuery } from '@engine/materials'
const surfaces = defineMaterials({ version: 1, profiles: {
  stone: { light: { albedo: .4, roughness: .7, metalness: 0, reflectance: .2 } }
} })
const sample = surfaceQuery(surfaces.stone)
console.log(sample(1, 2).light.roughness)`,
  ],
  storage: [
    'Speichern, Laden und Datentransfer',
    'GameStorage kapselt Speicherzugriffe pro Spiel und Profil. DatabaseManager validiert registrierte Schlüssel und führt einen Stapel atomar aus. Das Beispiel verwendet flüchtigen Speicher. Für die PWA dient IndexedDBStore als Adapter. Nach einer unsicheren Bestätigung den Wert neu lesen. encodeSave und decodeSave verwenden ein versioniertes Format. [Importregeln und Fehlerfälle](../storage.md) erläutern die Spielintegration.',
    `import { DatabaseManager, GameStorage, MemoryStore } from '@engine/storage'
const host = new DatabaseManager(new MemoryStore(), 'demo')
const time = host.register<number>({ name: 'time', schema: 1, policy: 'minimum',
  accepts: (value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0 })
const storage = new GameStorage(host)
await storage.save(time, 48000)
console.log(await storage.load(time))
host.close()`,
  ],
}

// Compile each snippet as a separate consumer against the public declarations.
const cfg = ts.getParsedCommandLineOfConfigFile(
  'tsconfig.json',
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'))
    },
  }
)!
const options = {
  ...cfg.options,
  skipLibCheck: true,
  noEmit: true,
  paths: { ...cfg.options.paths, '@engine/*': ['./dist-engine/*/index.d.ts'] },
}
const host = ts.createCompilerHost(options)
const original = host.getSourceFile.bind(host)
const examples = new Map(release.modules.map((name) => ['example-' + name + '.ts', guides[name]?.[2]]))
host.getSourceFile = (file, language, ...rest) => {
  const example = examples.get(file)
  return example ? ts.createSourceFile(file, example, language) : original(file, language, ...rest)
}
const snippets = ts.createProgram([...examples.keys()], options, host)
const errors = ts.getPreEmitDiagnostics(snippets)
if (errors.length) throw Error(ts.formatDiagnostics(errors, host))

const files = release.modules.map((name) => 'dist-engine/' + name + '/index.d.ts')
const program = ts.createProgram(files, {
  noEmit: true,
  skipLibCheck: true,
  types: [],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
})
const checker = program.getTypeChecker()
const output = new Map<string, string>()
const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed })
const index = [
  '---',
  'schema: restlicht.api-index.v1',
  'version: ' + JSON.stringify(release.version),
  'modules: ' + JSON.stringify(release.modules),
  '---',
  '',
  '# RESTLICHT Engine · ' + release.codename,
  '',
  'Öffentliche Web-Module für TypeScript. Die Liste unter exports in jedem Dokument enthält die stabilen Namen des jeweiligen Einstiegspunkts. Importpfade beginnen mit `@engine/`. Die Deklarationen stammen aus dem ESM-Build. [Integration und Tests](../README.md) · [Release](../aurora-borealis.md) · [MCP-Ausblick](../stdio-mcp.md)',
  '',
  '| Modul | Aufgabe | Exporte |',
  '| --- | --- | ---: |',
]
for (const [i, name] of release.modules.entries()) {
  const entry = program.getSourceFile(files[i])
  if (!entry || !guides[name]) throw Error('Fehlender Build oder Leitfaden für ' + name)
  const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(entry)!)
  const names = symbols.map((s) => s.name).sort()
  const [title, guide, example] = guides[name]
  const sections = [
    '---',
    'schema: restlicht.module.v1',
    'version: ' + JSON.stringify(release.version),
    'module: "@engine/' + name + '"',
    'source: "engine/' + name + '/index.ts"',
    'exports: ' + JSON.stringify(names),
    '---',
    '',
    '# ' + title,
    '',
    '[Modulübersicht](README.md) · [Quellcode](../../../engine/' + name + '/index.ts)',
    '',
    guide,
    '',
    '## Beispiel',
    '',
    '```ts',
    example,
    '```',
    '',
    '## Öffentliche Signaturen',
    '',
  ]
  // Keep file-local helper types that appear in a public signature (e.g. mount options).
  const sources = program
    .getSourceFiles()
    .filter((f) => f.fileName.replaceAll('\\', '/').includes('dist-engine/' + name + '/'))
    .sort((a, b) => (a.fileName < b.fileName ? -1 : 1))
  for (const source of sources) {
    const declarations = source.statements.flatMap((node) => {
      if (
        ts.isExportDeclaration(node) &&
        (!node.moduleSpecifier || node.moduleSpecifier.getText(source).includes("'./"))
      )
        return []
      if (ts.isClassDeclaration(node)) {
        const members = node.members.filter(
          (m) => !(ts.getCombinedModifierFlags(m as ts.Declaration) & ts.ModifierFlags.Private)
        )
        return [
          ts.factory.updateClassDeclaration(
            node,
            node.modifiers,
            node.name,
            node.typeParameters,
            node.heritageClauses,
            members
          ),
        ]
      }
      return [node]
    })
    if (!declarations.length) continue
    sections.push(
      '### ' + basename(source.fileName),
      '',
      '```ts',
      ...declarations.map((d) => printer.printNode(ts.EmitHint.Unspecified, d, source)),
      '```',
      ''
    )
  }
  output.set(name + '.md', sections.join('\n'))
  index.push('| [@engine/' + name + '](' + name + '.md) | ' + title + ' | ' + names.length + ' |')
}
index.push(
  '',
  '## Aktualisierung',
  '',
  'Nach einer API-Änderung `npm run docs:api` ausführen und die Änderungen prüfen. Die redaktionellen Hinweise stehen in `tools/engine/docs.ts`. Die CI vergleicht den frischen Build mit allen Markdown-Dateien über `npm run docs:check`.',
  ''
)
output.set('README.md', index.join('\n'))
if (!check) mkdirSync(directory, { recursive: true })
for (const [file, text] of output) {
  const path = join(directory, file)
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) throw Error('Veraltete Dokumentation: ' + file)
  } else writeFileSync(path, text)
}
for (const file of readdirSync(directory)) {
  if (file.endsWith('.md') && !output.has(file)) throw Error('Verwaiste API-Dokumentation: ' + file)
}
console.log('API-Dokumentation · ' + release.modules.length + ' Module · ' + release.version)
