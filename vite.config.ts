import { defineConfig } from 'vitest/config'
import { entries } from './sdk/xtend.mjs'
import { aliases, provenance } from './tools/engine/provenance'
import { engineAlias, graph, reloadSystems } from './tools/engine/graph'

export default defineConfig(({ command }) => ({
  // Match browser ESM in Vitest, whose CommonJS shim otherwise activates UMD code.
  define: process.env.VITEST ? { module: 'undefined' } : {},
  plugins: [reloadSystems(), provenance(), graph('restlicht')],
  resolve: {
    alias: [...aliases, engineAlias(command === 'build')],
    dedupe: ['three'],
  },
  optimizeDeps: { entries: ['index.html'], exclude: Object.keys(entries) },
  server: { watch: { ignored: ['**/.sdk/**'] } },
  test: { include: ['{tests,src,sdk}/**/*.{test,spec}.ts'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
}))
