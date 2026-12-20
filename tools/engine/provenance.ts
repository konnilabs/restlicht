import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { checkout, entries, trackedFiles, verify } from '../../sdk/xtend.mjs'

const prefix = normalizePath(checkout) + '/'
export const aliases = Object.entries(entries).map(([name, file]) => ({
  find: new RegExp('^' + name + '$'),
  replacement: prefix + file,
}))

export function provenance(arcade = false): Plugin {
  const pin = verify()
  const tracked = trackedFiles()
  const loaded = new Map<string, string>()
  return {
    name: 'xtend-github',
    enforce: 'pre',
    resolveId(source) {
      // The exact alias plugin has already handled the permitted bare names.
      if (source.startsWith('@ccslabs/xtend')) this.error('Kein lokaler XTend-Export für ' + source)
    },
    load(id) {
      const file = id.split('?')[0]
      if (file.startsWith(prefix)) loaded.set(id, tracked(file))
      else if (file.includes('node_modules/@ccslabs/xtend')) this.error('Unerlaubte SDK-Quelle ' + file)
    },
    generateBundle(_, bundle) {
      for (const id of this.getModuleIds()) {
        const path = normalizePath(id)
        if (path.includes('/tools/levels/') || path.endsWith('/src/route.ts') || path.includes('/docs/kampagne/'))
          this.error('Entwicklerwerkzeug im Browsergraphen ' + path)
      }
      const graph = new Set<string>()
      for (const id of this.getModuleIds()) {
        const name = loaded.get(id)
        if (!name) continue
        graph.add(name)
        const info = this.getModuleInfo(id)!
        for (const dep of [...info.importedIds, ...info.dynamicallyImportedIds]) {
          if (!loaded.has(dep) && !dep.startsWith('\0vite/'))
            this.error('Externer SDK-Import ' + name + ' → ' + dep)
        }
      }
      // xtend.js only re-exports its registry. Require that wrapper in the graph
      // and the actual registry, kernel and dynamically loaded runtime in output.
      if (!graph.has('xtend.js') || graph.has('xtend.ssr.mjs'))
        this.error('XTend-Browser-Einstieg fehlt oder SSR-Build erkannt.')
      const chunks: Record<string, string[]> = {}
      const resources: Record<string, string> = {}
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'asset') {
          // new URL(..., import.meta.url) in the optional Classic loader emits raw JS assets.
          for (const original of chunk.originalFileNames) {
            const file = normalizePath(resolve(arcade ? 'arcade' : '.', original))
            if (!file.startsWith(prefix)) continue
            resources[chunk.fileName] = tracked(file)
            if (!readFileSync(file).equals(Buffer.from(chunk.source)))
              this.error('Veränderte XTend-Ressource ' + original)
          }
          continue
        }
        for (const [id, info] of Object.entries(chunk.modules)) {
          const name = loaded.get(id)
          if (name && info.renderedLength > 0) (chunks[chunk.fileName] ??= []).push(name)
        }
      }
      const bundled = new Set(Object.values(chunks).flat())
      for (const name of [
        'xtend-registry.mjs',
        'rmt-kernel/dist/scheduler.js',
        'xtendrmt/rmt-runtime.esm.js',
        'xtendrmt/rmt-kernel-orchestration-controller.js',
        'fabric/xtend-fabric.js',
      ]) {
        if (!bundled.has(name)) this.error('Modul fehlt im XTend-Bundle ' + name)
      }
      this.emitFile({
        type: 'asset',
        fileName: 'xtend.json',
        source: JSON.stringify({ ...pin, entries, chunks, resources }, null, 2),
      })
      this.emitFile({
        type: 'asset',
        fileName: 'xtend-LICENSE.txt',
        source: readFileSync(join(checkout, 'LICENSE')),
      })
      const libraries = arcade
        ? ['three']
        : ['three', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono', '@fontsource-variable/manrope']
      const licenses = libraries.map(
        (name) => name + '\n\n' + readFileSync(join('node_modules', name, 'LICENSE'), 'utf8')
      )
      this.emitFile({ type: 'asset', fileName: 'third-party-LICENSE.txt', source: licenses.join('\n\n') })
      console.log(
        '[XTend] ' +
          bundled.size +
          ' verifizierte Module in ' +
          Object.keys(chunks).length +
          ' Chunks · ' +
          pin.commit
      )
    },
  }
}
