// Bundle the local TypeScript entry in memory only. This module has no browser entry.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
const { outputFiles } = await build({
  entryPoints: ['tools/levels/cli.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  target: 'node24',
})
try {
  const run = new Function('require', outputFiles[0].text)
  run(createRequire(import.meta.url))
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exitCode = 1
}
