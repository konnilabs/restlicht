import { defineConfig } from 'vite'
import release from './engine/release.json'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const bare = mode === 'bare'
  const modules = bare ? release.bare : release.modules
  return {
    publicDir: false,
    plugins: [{
      name: 'engine-release',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'release.json', source: JSON.stringify({ ...release, modules }, null, 2) + '\n' })
      },
    }],
    build: {
      target: 'es2022',
      outDir: bare ? 'dist-engine-bare' : 'dist-engine',
      emptyOutDir: true,
      lib: {
        entry: Object.fromEntries(modules.map((id) => [id, resolve('engine', id, 'index.ts')])),
        formats: ['es'],
        fileName: (_, id) => id + '/index.js',
      },
      rollupOptions: { external: (id) => /^(?:three|@ccslabs\/xtend(?:-rmt-kernel)?)(?:\/|$)/.test(id) },
    },
  }
})
