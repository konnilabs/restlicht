import { test } from 'node:test'
import { throws } from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkLockfile, verify } from './xtend.mjs'
import pin from './xtend.lock.json' with { type: 'json' }

test('Der echte Checkout lehnt eine isolierte falsche Commit-ID ab', t => {
  const dir = mkdtempSync(join(tmpdir(), 'restlicht-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'xtend.lock.json')
  writeFileSync(file, JSON.stringify({ ...pin, commit: '0'.repeat(40) }))
  throws(() => verify(file), /Falscher Pin/)
})

test('Auch indirekte, umbenannte Registry-Pakete werden abgelehnt', t => {
  const dir = mkdtempSync(join(tmpdir(), 'restlicht-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'package-lock.json')
  writeFileSync(file, JSON.stringify({ packages: {
    'node_modules/ui/node_modules/kernel': {
      resolved: 'https://registry.npmjs.org/%40ccslabs%2fxtend-rmt-kernel/-/xtend-rmt-kernel-0.9.1.tgz'
    }
  } }))
  throws(() => checkLockfile(file), /XTend in package-lock/)
})
