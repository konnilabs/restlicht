import { mkdtempSync, copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import ts from 'typescript'

const read = (p) => readFileSync(p, 'utf8')
const imports = (p) => ts.preProcessFile(read(p), true, true).importedFiles.map((f) => f.fileName)
const release = JSON.parse(read('engine/release.json'))
const lib = release.modules
const external = (name, spec) =>
  (['three', 'illumination'].includes(name) && /^three(\/|$)/.test(spec)) ||
  (name === 'xtend' && spec === '@ccslabs/xtend')
const arg = process.argv[2]
const tsc = resolve('node_modules/typescript/bin/tsc')
const compile = (cwd, args) => execFileSync(process.execPath, [tsc, ...args], { cwd, stdio: 'inherit' })

if (arg === 'sources') {
  for (const name of lib) {
    const root = resolve('engine', name)
    for (const file of readdirSync(root, { recursive: true }).filter((p) => p.endsWith('.ts'))) {
      const path = resolve(root, file)
      for (const spec of imports(path)) {
        const internal = spec.startsWith('.') && !relative(root, resolve(dirname(path), spec)).startsWith('..')
        assert(internal || external(name, spec), 'Invalid adapter dependency ' + path + ' → ' + spec)
      }
    }
  }
  for (const dir of ['src', 'arcade']) {
    for (const file of readdirSync(dir, { recursive: true }).filter((p) => p.endsWith('.ts'))) {
      for (const spec of imports(join(dir, file))) {
        assert(
          !/(^|\/)\.?sdk\/|@ccslabs\/|(^|\/)(dist-)?engine\//.test(spec) || spec.startsWith('@engine/'),
          file + ' → ' + spec
        )
        if (spec.startsWith('@engine/'))
          assert(
            lib.some((k) => spec === '@engine/' + k),
            'Private import ' + spec
          )
        if (dir === 'arcade') assert(!spec.includes('../') && !spec.startsWith('/'), file + ' → ' + spec)
      }
    }
  }
  const opts = ts.getParsedCommandLineOfConfigFile(resolve('tsconfig.json'), {}, ts.sys).options
  for (const [name, entry] of Object.entries({
    '@ccslabs/xtend': 'xtend.d.ts',
    '@ccslabs/xtend/registry': 'xtend.d.ts',
    '@ccslabs/xtend-rmt-kernel': 'rmt-kernel/dist/scheduler.d.ts',
  })) {
    const path = ts.resolveModuleName(name, resolve('engine/xtend/index.ts'), opts, ts.sys).resolvedModule
      ?.resolvedFileName
    assert.equal(path, resolve('.sdk/xtend', entry))
    console.log(name, '→', entry)
  }
  // Also catch ambient APIs used solely in function bodies, absent from the declaration.
  const sandbox = mkdtempSync(join(tmpdir(), 'rl-types-'))
  try {
    copyFileSync('engine/core/index.ts', join(sandbox, 'index.ts'))
    writeFileSync(
      join(sandbox, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          types: [],
          lib: ['ES2022'],
          target: 'ES2022',
          skipLibCheck: false,
          noEmit: true,
        },
      })
    )
    compile(sandbox, [])
  } finally {
    rmSync(sandbox, { recursive: true, force: true })
  }
  console.log('Source boundaries OK')
} else if (arg === 'library') {
  const dir = mkdtempSync(join(tmpdir(), 'rl-core-'))
  try {
    assert(!dir.startsWith(process.cwd() + '/'))
    assert.deepEqual(JSON.parse(read('dist-engine/release.json')), release)
    for (const name of lib) {
      const base = 'dist-engine/' + name + '/index.'
      for (const ext of ['js', 'd.ts']) {
        const specs = imports(base + ext)
        for (const spec of specs)
          assert(
            external(name, spec) || (ext === 'd.ts' && /^\.\/[a-zA-Z0-9_./-]+$/.test(spec) && !spec.includes('..')),
            name + ' → ' + spec
          )
        if (ext === 'js' && ['three', 'xtend'].includes(name))
          assert(specs.includes(name === 'three' ? 'three' : '@ccslabs/xtend'))
        if (name === 'core') copyFileSync(base + ext, join(dir, 'index.' + ext))
      }
    }
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          strict: true,
          types: [],
          lib: ['ES2022'],
          skipLibCheck: false,
        },
      })
    )
    writeFileSync(
      join(dir, 'run.ts'),
      `
import {Runtime} from './index.js'
const rt=new Runtime<'fire', 'right','x','resume'>()
const events:string[]=[]
let distance=0
rt.add({id:'sim',control(c){if(c==='resume')rt.resume()},
  tick({actions,held,deltas}){
    events.push(...actions)
    distance+=(held.right??0)+(deltas.x??0)
  },
  dispose(){events.push('disposed')}
})
rt.start()
rt.frame(0)
rt.action('fire')
rt.delta('x',7)
rt.hold('right',1)
rt.frame(2)
rt.frame(51)
rt.pause()
rt.action('fire')
rt.control('resume')
rt.frame(10000)
rt.dispose()
rt.dispose()
if(distance!==10||events.join(',')!=='fire,disposed')throw Error('Isolation failed')
`
    )
    compile(dir, [])
    execFileSync(process.execPath, ['run.js'], { cwd: dir, env: {}, stdio: 'inherit' })
    console.log('Standalone Core ESM + declarations OK (ES2022, types [], strict, skipLibCheck false)')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
} else if (arg === 'apps') {
  for (const app of ['restlicht', 'arcade', 'bare']) {
    const dir = app === 'restlicht' ? 'dist' : app === 'arcade' ? 'dist-arcade' : 'dist-arcade-bare'
    const report = JSON.parse(read('.tmp/engine-graphs/' + app + '.json'))
    const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    if (app !== 'bare') {
      const pin = JSON.parse(read('sdk/xtend.lock.json'))
      const sdk = JSON.parse(read(dir + '/xtend.json'))
      assert.equal(sdk.commit, pin.commit)
      assert(Object.values(sdk.chunks).flat().includes('rmt-kernel/dist/scheduler.js'))
    } else {
      for (const file of files) {
        assert.match(file.name, /^(index\.html|third-party-LICENSE\.txt|[\w-]+\.(js|css))$/)
        assert.doesNotMatch(
          read(join(file.parentPath, file.name)),
          /restlicht|@ccslabs|\bxtend\b|rmt-kernel|\/levels\/|\.glb\b/i
        )
      }
      for (const mod of ['three', 'core', 'browser'])
        assert.equal(read('dist-engine/' + mod + '/index.js'), read('dist-engine-bare/' + mod + '/index.js'))
    }
    const chunks = report.chunks.map((c) => c.file)
    for (const chunk of report.chunks)
      for (const dep of [...chunk.dynamic, ...chunk.imports]) assert(chunks.includes(dep), dep)
    console.log(
      app,
      report.required.join(', '),
      report.ids.length + ' IDs',
      chunks.length + ' chunks',
      files.length + ' files'
    )
  }
} else throw Error('Expected sources, library or apps')
