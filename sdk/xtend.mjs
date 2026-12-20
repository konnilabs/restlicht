import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const lock = join(root, 'sdk/xtend.lock.json')
const remote = 'https://github.com/konnilabs/xtend.git'
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 8 << 20 }).trim()
const check = (condition, message) => { if (!condition) throw new Error('[XTend] ' + message) }

export const checkout = join(root, '.sdk/xtend')
export const entries = {
  '@ccslabs/xtend': 'xtend.js',
  '@ccslabs/xtend/registry': 'xtend.js',
  '@ccslabs/xtend-rmt-kernel': 'rmt-kernel/dist/scheduler.js'
}

function readPin(file) {
  const pin = json(file)
  check(pin.remote === remote && pin.version === '0.9.1' && /^[a-f0-9]{40}$/.test(pin.commit),
    'Ungültige Quelle, Version oder Commit-ID in ' + file)
  return pin
}

export function checkLockfile(file) {
  // Includes package aliases, transitive dependencies and URL-encoded scoped tarball URLs.
  const source = JSON.stringify(json(file)).replace(/%40/ig, '@').replace(/%2f/ig, '/')
  check(!/@ccslabs\/xtend/i.test(source), 'XTend in package-lock.json gefunden. Alle XTend-Pakete ausschließlich aus dem Git-Checkout beziehen.')
}

function checkSource(dir, pin) {
  check(existsSync(join(dir, '.git')), 'Checkout fehlt. Im Projekt npm run sdk:sync ausführen.')
  check(git(dir, 'remote', 'get-url', '--all', 'origin') === remote, 'Falsches Git-Remote. Erwartet ' + remote)
  const head = git(dir, 'rev-parse', 'HEAD')
  check(head === pin.commit, 'Falscher Pin. Erwartet ' + pin.commit + ', gefunden ' + head)
  check(git(dir, 'rev-parse', '--abbrev-ref', 'HEAD') === 'HEAD', 'Detached HEAD erwartet.')
  const changes = git(dir, '--no-optional-locks', 'status', '--porcelain', '--untracked-files=all', '--ignored')
  check(!changes, 'Checkout verändert. Änderungen erst sichern und .sdk/xtend neu beziehen.\n' + changes.slice(0, 300))
  const sdk = json(join(dir, 'package.json'))
  const kernel = json(join(dir, 'rmt-kernel/package.json'))
  const browser = sdk.exports['.']
  const scheduler = kernel.exports['.']
  check(sdk.name === '@ccslabs/xtend' && kernel.name === '@ccslabs/xtend-rmt-kernel' &&
    sdk.version === pin.version && kernel.version === pin.version && sdk.workspaces.includes('rmt-kernel') &&
    browser.browser === './xtend.js' && browser.node.import === './xtend.ssr.mjs' &&
    sdk.exports['./registry'].browser === browser.browser && scheduler.import === './dist/scheduler.js',
  'SDK-Version oder ESM-Exports stimmen nicht mit den erwarteten Einstiegspunkten überein.')
  const pathMap = json(join(root, 'tsconfig.json')).compilerOptions.paths
  for (const [name, entry] of Object.entries(entries)) {
    const types = name === kernel.name ? join(dir, 'rmt-kernel', scheduler.types) : join(dir, browser.types)
    check(existsSync(join(dir, entry)) && existsSync(types) && pathMap[name]?.length === 1 &&
      resolve(root, pathMap[name][0]) === join(checkout, relative(dir, types)), 'Falscher ESM- oder TypeScript-Pfad für ' + name)
  }
}

// Compare every loaded SDK file against its blob, even if an index flag hides local edits.
export function trackedFiles() {
  const files = new Map(git(checkout, 'ls-tree', '-r', '-z', 'HEAD').split('\0').filter(Boolean).map(line => {
    const [meta, file] = line.split('\t')
    return [file, meta.split(' ')[2]]
  }))
  return function verifyFile(file) {
    const name = relative(checkout, file).replaceAll('\\', '/')
    check(files.has(name) && realpathSync(file) === file, 'Unbekannter Modulpfad ' + file)
    const bytes = readFileSync(file)
    const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
    check(files.get(name) === blob, 'Datei weicht vom Commit ab ' + name)
    return name
  }
}

export function verify(pinFile = lock) {
  check(Number(process.versions.node.split('.')[0]) >= 24, 'Die verwendeten SDK-Exporte benötigen Node.js ≥ 24.')
  const pin = readPin(pinFile)
  checkLockfile(join(root, 'package-lock.json'))
  checkSource(checkout, pin)
  console.log('[XTend ' + pin.version + '] ' + pin.commit + ' · .sdk/xtend/{xtend.js, rmt-kernel/dist/scheduler.js}')
  return pin
}

function sync(update) {
  const pin = readPin(lock)
  if (existsSync(checkout)) checkSource(checkout, pin)
  if (update) {
    const [head] = git(root, 'ls-remote', '--exit-code', remote, 'refs/heads/main').split(/\s+/)
    check(/^[a-f0-9]{40}$/.test(head), 'GitHub konnte refs/heads/main nicht auflösen.')
    pin.commit = head
  }
  if (!existsSync(checkout) || update) {
    mkdirSync(dirname(checkout), { recursive: true })
    const fresh = mkdtempSync(checkout + '-')
    try {
      git(fresh, 'init', '-q')
      git(fresh, 'remote', 'add', 'origin', remote)
      git(fresh, 'fetch', '--depth=1', '--no-tags', 'origin', pin.commit)
      git(fresh, 'checkout', '-q', '--detach', pin.commit)
      checkSource(fresh, pin)
      if (existsSync(checkout)) {
        // Only switch an already verified clean working tree, preserving its old Git objects.
        git(checkout, 'fetch', '--depth=1', '--no-tags', fresh, pin.commit)
        git(checkout, 'checkout', '-q', '--detach', pin.commit)
      } else {
        renameSync(fresh, checkout)
      }
      if (update) writeFileSync(lock, JSON.stringify(pin, null, 2) + '\n')
    } finally {
      rmSync(fresh, { recursive: true, force: true })
    }
  }
  verify()
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    if (process.argv[2] === 'sync') sync(process.argv[3] === '--update')
    else if (process.argv[2] === 'verify') verify()
    else throw new Error('node sdk/xtend.mjs sync [--update] | verify')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
