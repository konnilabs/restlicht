import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const candidates = [
  process.env.BLENDER_BIN,
  'blender',
  '/Applications/Blender.app/Contents/MacOS/Blender',
  '/opt/homebrew/bin/blender',
  '/usr/local/bin/blender',
  'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe',
].filter(Boolean)
let blender
for (const cmd of candidates) {
  const probe = spawnSync(cmd, ['--version'], { encoding: 'utf8' })
  if (probe.status === 0 && /^Blender \d+\./.test(probe.stdout)) {
    console.log(probe.stdout.split('\n')[0], cmd)
    blender = cmd
    break
  }
}
if (!blender) throw new Error('Blender nicht gefunden. BLENDER_BIN auf die ausführbare Datei setzen.')

const result = spawnSync(blender, [
  '--background', '--factory-startup', '--disable-autoexec',
  '--python-exit-code', '1', '--python', 'tools/blender/build_assets.py',
  '--', '--source-dir', 'art/blender/generated', '--out-dir', 'public/assets/models', ...process.argv.slice(2),
], { cwd: root, stdio: 'inherit', env: { ...process.env, BLENDER_BIN: blender } })
if (result.error) throw result.error
if (result.status !== 0) throw new Error('Blender-Export fehlgeschlagen.')
