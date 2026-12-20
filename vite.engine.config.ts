import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const bare = mode === 'bare'
  const modules = bare ? ['core', 'browser', 'three'] : ['core', 'browser', 'assets', 'geometry', 'three', 'xtend']
  return {
    publicDir: false,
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
