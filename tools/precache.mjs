import { createHash } from 'node:crypto'
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('../dist/', import.meta.url))
const template = await readFile(new URL('./sw.js', import.meta.url), 'utf8')
const entries = await readdir(dir, { recursive: true, withFileTypes: true })
// Vite may copy Finder metadata from public/. Match .dockerignore so the local
// build and the container have the same cache revision and offline resources.
for (const entry of entries) {
  if (entry.isFile() && entry.name === '.DS_Store') await unlink(join(entry.parentPath, entry.name))
}
const files = entries
  .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
  .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
  .filter((path) => path !== 'sw.js')
  .sort()

if (!files.includes('index.html') || !files.includes('manifest.webmanifest')) {
  throw new Error('Offline-Build benötigt index.html und manifest.webmanifest in dist/.')
}
const manifest = {}
for (const path of files) {
  const url = '/' + path.split(sep).map(encodeURIComponent).join('/')
  const hash = createHash('sha256')
    .update(await readFile(join(dir, path)))
    .digest('base64')
  manifest[url] = 'sha256-' + hash
}
// Include worker logic in the revision. Regenerating an unchanged build is idempotent.
const source = `const files = ${JSON.stringify(manifest, null, 2)}\n${template}`
const revision = createHash('sha256').update(source).digest('hex').slice(0, 20)
await writeFile(join(dir, 'sw.js'), `const revision = '${revision}'\n${source}`)
console.log(`[PWA] ${files.length} Dateien + Service Worker · ${revision}`)
