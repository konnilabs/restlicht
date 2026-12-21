import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { normalizePath, type Plugin } from 'vite'
import { relative, resolve } from 'node:path'

import release from '../../engine/release.json'

type App = 'restlicht' | 'arcade' | 'bare'

export const engineAlias = (build: boolean, bare = false) => ({
  find: new RegExp('^@engine/(' + release.modules.join('|') + ')$'),
  replacement: normalizePath(
    resolve(build ? (bare ? 'dist-engine-bare' : 'dist-engine') + '/$1/index.js' : 'engine/$1/index.ts')
  ),
})

/** Inspect resolved IDs as well as emitted modules so a split or unused dynamic entry cannot hide a dependency. */
export function graph(app: App): Plugin {
  const relativeId = (id: string) => normalizePath(id.startsWith('\0') ? id : relative(process.cwd(), id))
  const ids = new Set<string>()
  const arcade = app !== 'restlicht',
    bare = app === 'bare'
  const prefix = bare ? 'dist-engine-bare/' : 'dist-engine/'
  return {
    name: 'application-boundaries',
    apply: 'build',
    generateBundle(_, bundle) {
      const seen = new Set<string>()
      for (const moduleId of this.getModuleIds()) {
        const id = relativeId(moduleId)
        ids.add(id)
        if (/(^|\/)tools\/|^docs\/|^src\/route\.ts|^engine\//.test(id)) this.error('Non-runtime module: ' + id)
        if (arcade && /^(src|public|art|sdk)\//.test(id)) this.error('Game dependency: ' + id)
        if (bare && /(^|\/)\.sdk\/|@ccslabs\/|\/xtend\/|arcade\/hud\./.test(id))
          this.error('HUD dependency: ' + id)
        if (id.includes('node_modules/three/') && !id.startsWith('node_modules/three/'))
          this.error('Duplicate Three installation: ' + id)
      }
      const chunks = Object.values(bundle).flatMap((c) => {
        if (c.type === 'asset') return []
        const modules = Object.entries(c.modules)
          .filter(([, m]) => m.renderedLength > 0)
          .map(([k]) => relativeId(k))
        for (const m of modules) seen.add(m)
        if (bare && /\bxtend\b|@ccslabs|restlicht|rmt-kernel/i.test(c.code))
          this.error('Forbidden payload in ' + c.fileName)
        return [{ file: c.fileName, entry: c.isEntry, imports: c.imports, dynamic: c.dynamicImports, modules }]
      })
      const required = [
        'core',
        'browser',
        'three',
        ...(!bare ? ['xtend'] : []),
        ...(!arcade ? ['assets', 'geometry', 'lighting', 'materials', 'storage', 'illumination'] : []),
      ]
      for (const id of required)
        if (!seen.has(prefix + id + '/index.js')) this.error('Engine entry missing: ' + id)
      for (const m of seen)
        if (m.startsWith('dist-engine') && !required.some((id) => m === prefix + id + '/index.js'))
          this.error('Unexpected adapter: ' + m)
      if (!seen.has('node_modules/three/build/three.module.js')) this.error('Missing Three runtime')
      if (!bare && !seen.has('.sdk/xtend/rmt-kernel/dist/scheduler.js')) this.error('Missing RMT kernel')
      if (arcade) {
        if (!seen.has('arcade/' + (bare ? 'bare' : 'hud') + '.ts')) this.error('Wrong HUD variant')
        if (bare)
          this.emitFile({
            type: 'asset',
            fileName: 'third-party-LICENSE.txt',
            source: readFileSync('node_modules/three/LICENSE'),
          })
      }
      mkdirSync('.tmp/engine-graphs', { recursive: true })
      const manifest = { app, required, ids: [...ids].sort(), chunks }
      writeFileSync('.tmp/engine-graphs/' + app + '.json', JSON.stringify(manifest, null, 2) + '\n')
    },
    writeBundle(output, bundle) {
      if (!arcade) return
      const dir = output.dir!
      const entries = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
      for (const f of entries) {
        const name = normalizePath(relative(dir, resolve(f.parentPath, f.name)))
        if (!Object.hasOwn(bundle, name)) this.error('Untracked copy in ' + app + ': ' + name)
        if (bare && !/^(index\.html|third-party-LICENSE\.txt|assets\/[^/]+\.(js|css))$/.test(name))
          this.error('Unexpected file in bare build: ' + name)
      }
    },
  }
}

/** Stateful modules own resources until pagehide. Do not retain instances across edits. */
export function reloadSystems(): Plugin {
  return {
    name: 'reload-stateful-systems',
    apply: 'serve',
    handleHotUpdate({ file, server }) {
      const path = normalizePath(relative(process.cwd(), file))
      if (/^(engine|src|arcade)\/.*\.(ts|json)$/.test(path)) {
        server.ws.send({ type: 'full-reload' })
        return []
      }
    },
  }
}
