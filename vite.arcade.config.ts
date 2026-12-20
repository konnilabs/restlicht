import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { aliases, provenance } from './tools/engine/provenance'
import { engineAlias, graph, reloadSystems } from './tools/engine/graph'

export default defineConfig(({ mode, command }) => {
  const bare = mode === 'bare'
  return {
    root: resolve('arcade'),
    publicDir: false,
    plugins: [reloadSystems(), ...(!bare ? [provenance(true)] : []), graph(bare ? 'bare' : 'arcade')],
    resolve: {
      dedupe: ['three'],
      alias: [
        { find: /^@arcade\/hud$/, replacement: resolve(bare ? 'arcade/bare.ts' : 'arcade/hud.ts') },
        engineAlias(command === 'build', bare),
        ...(!bare ? aliases : []),
      ],
    },
    preview: { host: '127.0.0.1', port: bare ? 4175 : 4174, strictPort: true },
    build: {
      target: 'es2022',
      emptyOutDir: true,
      outDir: resolve(bare ? 'dist-arcade-bare' : 'dist-arcade'),
      chunkSizeWarningLimit: 750,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/three/')) return 'three'
          },
        },
      },
    },
  }
})
