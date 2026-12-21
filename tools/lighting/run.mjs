// Bundle the build tool in memory, isolated from the browser graph.
import { build } from 'esbuild'
import { createRequire } from 'node:module'

const { outputFiles } = await build({
  entryPoints: ['tools/lighting/cli.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  target: 'node24',
})
new Function('require', outputFiles[0].text)(createRequire(import.meta.url))
