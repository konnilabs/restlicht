import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  DatabaseManager,
  GameStorage,
  MemoryStore,
  StorageFault,
  decodeSave,
  encodeSave,
  type StorageCommand,
  type StorageKey,
  type StoragePort,
  type TransactionStore,
} from '@engine/storage'
import { Progress, fileFormat } from '../src/storage'
import { levels } from '../src/levels'
import catalog from '../public/levels/index.json'
import { scoreKey } from '../src/sim'
import { settingsKey } from '../src/options'
import type { Options } from '../src/types'
import type { CatalogEntry } from '../src/campaign'

afterEach(() => vi.unstubAllGlobals())

const options: Options = {
  sound: true,
  calm: false,
  developer: false,
  footsteps: true,
  sensitivity: 1,
  bob: 0,
  quality: 'Hoch',
  fov: 80,
}
const key: StorageKey<number> = {
  name: 'time',
  accepts: (x): x is number => typeof x === 'number' && x > 0,
  policy: 'minimum',
  schema: 1,
}
function make(store: TransactionStore, id = 'game', profile = 'user', def = key) {
  const host = new DatabaseManager(store, id, profile)
  host.register(def)
  return new GameStorage(host)
}
const expectCode = (task: Promise<unknown>, code: string) => expect(task).rejects.toMatchObject({ code })

describe('GameStorage and DatabaseManager', () => {
  it('scopes identical keys and confirms only committed improvements', async () => {
    const store = new MemoryStore(),
      a = make(store),
      b = make(store)
    expect(await a.load(key)).toBeNull()
    await a.seed(key, 60)
    const changes = await Promise.all([a.save(key, 48), b.save(key, 52)])
    expect(changes[0]).toEqual({ value: 48, previous: 60, changed: true, version: 2 })
    expect(changes[1]).toEqual({ value: 48, previous: 48, changed: false, version: 2 })
    expect((await b.save(key, 48)).changed).toBe(false)
    expect((await b.seed(key, 42)).value).toBe(48)
    expect(await make(store, 'other').load(key)).toBeNull()
    expect(await make(store, 'game', 'other').load(key)).toBeNull()
    await expectCode(a.save(key, NaN), 'invalid')
    await expectCode(a.transaction([{ op: 'read', key: 'secret' }]), 'invalid')
    await expectCode(
      a.transaction([
        { op: 'read', key: 'time' },
        { op: 'save', key: 'time', value: 45 },
      ]),
      'invalid'
    )
  })

  it('migrates before reads and checks write revisions independently of the schema', async () => {
    const store = new MemoryStore()
    await make(store).save(key, 2)
    const newer = { ...key, schema: 2, migrate: (v: unknown) => Number(v) * 1000 }
    const client = make(store, 'game', 'user', newer)
    expect((await client.read(newer)).value).toBe(2000)
    await expectCode(client.save(newer, 1500, 0), 'conflict')
    await client.save(newer, 1500, 1)
    await expectCode(make(store).save(key, 1000), 'newer')
    expect(await client.load(newer)).toBe(1500)
    await expectCode(make(store, 'game', 'user', { ...key, schema: 3 }).save(key, 1000), 'corrupt')
  })

  it('requires a new read after a lost write acknowledgement', async () => {
    const db = new DatabaseManager(new MemoryStore(), 'game')
    db.register(key)
    let disconnect = true
    const client = new GameStorage({
      async execute(cmds) {
        const result = await db.execute(cmds)
        if (disconnect) {
          disconnect = false
          throw Error('Disconnected')
        }
        return result
      },
    })
    await expectCode(client.save(key, 21), 'uncertain')
    await expectCode(client.save(key, 19), 'uncertain')
    expect(await client.load(key)).toBe(21)
    expect((await client.save(key, 19)).value).toBe(19)
  })

  it('rejects a failed transaction even when the update callback completed', async () => {
    const client = make({
      async run(_keys, _write, update) {
        update([undefined])
        throw new DOMException('Full', 'QuotaExceededError')
      },
    })
    await expectCode(client.save(key, 1), 'quota')
  })
})

const entry = { id: 'office-01', revision: '6a6bdda249472b32' } as CatalogEntry
const classic = {
  type: 'classic' as const,
  levelId: levels[0].id,
  seed: levels[0].seed,
  version: levels[0].version,
}
const campaign = { type: 'campaign' as const, levelId: entry.id, revision: entry.revision }
const bytes = (ms: number) =>
  encodeSave(fileFormat, {
    settings: { quality: 'Ultra', fov: 85 },
    bestTimes: [
      { ...classic, timeMs: ms },
      { ...campaign, timeMs: ms },
    ],
  })

async function player(store: TransactionStore, bridge = false) {
  const host = new DatabaseManager(store, fileFormat.gameId)
  const port: StoragePort = {
    async execute(commands: readonly StorageCommand[]) {
      const serial = (v: unknown) => JSON.parse(JSON.stringify(v))
      return serial(await host.execute(serial(commands)))
    },
  }
  const game = new Progress(host, bridge ? port : host)
  await game.initialize({ ...options })
  await game.levels([...levels, entry])
  return game
}

describe('portable RESTLICHT files', () => {
  it('migrates old data once and merges simultaneous independent settings changes', async () => {
    const store = new MemoryStore()
    const old = { [scoreKey(entry)]: '67000' }
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => old[k] } })
    const a = await player(store),
      b = await player(store)
    expect(a.best(entry)).toBe(67000)
    await Promise.all([a.patch({ fov: 75 }), b.patch({ bob: 41 })])
    old[scoreKey(entry)] = '88000'
    const reload = await player(store)
    expect(reload.best(entry)).toBe(67000)
    expect(decodeSave(fileFormat, await reload.exportFile()).settings).toMatchObject({ fov: 75, bob: 41 })
    expect(old[scoreKey(entry)]).toBe('88000')
  })

  it('keeps the previous Office record separate after placing the cooler', async () => {
    const current = catalog.levels.find((row) => row.id === entry.id)! as CatalogEntry
    const store = new MemoryStore()
    const old = await player(store)
    await old.confirm(await old.preview(bytes(48000)), false)
    const game = await player(store)
    await game.levels([current])
    expect(game.best(current)).toBeNull()
    const update = encodeSave(fileFormat, {
      settings: {},
      bestTimes: [{ ...campaign, revision: current.revision, timeMs: 53000 }],
    })
    await game.confirm(await game.preview(update), false)
    const restart = await player(store)
    await restart.levels([current])
    expect(restart.best(entry)).toBe(48000)
    expect(restart.best(current)).toBe(53000)
  })

  it('transfers through a JSON-only host, accepts selected settings and keeps better times', async () => {
    const web = await player(new MemoryStore())
    const preview = await web.preview(bytes(48000))
    expect(preview.fresh).toBe(2)
    expect(web.best(entry)).toBeNull()
    expect((await web.confirm(preview, true)).options).toMatchObject({ quality: 'Ultra' })
    const local = new MemoryStore()
    const desktop = await player(local, true)
    const file = await web.exportFile()
    await desktop.confirm(await desktop.preview(file), true)
    const restarted = await player(local, true)
    expect(restarted.best(entry)).toBe(48000)
    expect(await restarted.exportFile()).toEqual(file)
    expect((await web.confirm(await web.preview(await restarted.exportFile()), false)).changed).toBe(0)
    const slower = await desktop.preview(bytes(52000))
    expect(slower.kept).toBe(2)
    expect((await desktop.confirm(slower, false)).changed).toBe(0)
    expect((await desktop.preview(bytes(46000))).faster).toBe(2)
  })

  it('rechecks faster concurrent scores and rejects stale settings without partial writes', async () => {
    const store = new MemoryStore()
    const a = await player(store),
      b = await player(store)
    const original = await a.preview(bytes(48000))
    await b.patch({ fov: 92 })
    await expectCode(a.confirm(original, true), 'conflict')
    expect((await player(store)).best(entry)).toBeNull()
    await b.confirm(await b.preview(bytes(46000)), false)
    expect((await a.confirm(original, false)).changed).toBe(0)
    expect(a.best(entry)).toBe(46000)
    const data = decodeSave(fileFormat, await a.exportFile())
    expect(data.settings?.fov).toBe(92)
    expect(data.bestTimes.map((r) => r.timeMs)).toEqual([46000, 46000])
  })

  it('skips foreign revisions and rejects malformed payloads before writing', async () => {
    const game = await player(new MemoryStore())
    const skipped = await game.preview(
      encodeSave(fileFormat, {
        bestTimes: [
          { ...campaign, revision: 'aaaaaaaaaaaaaaaa', timeMs: 48000 },
          { ...classic, seed: classic.seed + 1, timeMs: 48000 },
        ],
      })
    )
    expect(skipped.skipped).toBe(2)
    expect((await game.confirm(skipped, false)).changed).toBe(0)
    for (const bad of [
      null,
      {},
      { settings: { sound: 1 }, bestTimes: [] },
      { settings: { fov: -2 }, bestTimes: [] },
      { bestTimes: [{ ...classic, timeMs: 0 }] },
      {
        bestTimes: [
          { ...classic, timeMs: 1 },
          { ...classic, timeMs: 2 },
        ],
      },
    ]) {
      const document = JSON.parse(new TextDecoder().decode(bytes(5)))
      document.data = bad
      await expectCode(game.preview(new TextEncoder().encode(JSON.stringify(document))), 'invalid')
    }
    await expectCode(game.preview(new Uint8Array([0xff])), 'invalid')
    await expectCode(game.preview(new Uint8Array(fileFormat.maxBytes + 1)), 'too-large')
    const empty = { bestTimes: [] }
    await expectCode(game.preview(encodeSave({ ...fileFormat, gameId: 'other' }, empty)), 'foreign')
    await expectCode(game.preview(encodeSave({ ...fileFormat, schemaVersion: 2 }, empty)), 'newer')
    expect(game.best(entry)).toBeNull()
    expect(game.best(levels[0])).toBeNull()
  })

  it('keeps damaged values untouched, exposes session-only failure and reads disabled storage safely', async () => {
    const disabled = await player({
      async run() {
        throw new StorageFault('unavailable')
      },
    })
    expect(disabled.warning).toContain('Sitzung')
    await disabled.patch({ developer: true })
    await expectCode(disabled.exportFile(), 'unavailable')
    const store = new MemoryStore()
    const broken = new DatabaseManager(store, fileFormat.gameId)
    await new GameStorage(broken).save(broken.register({ ...key, name: settingsKey }), 11)
    const game = await player(store)
    expect(game.warning).toContain('beschädigt')
    await game.patch({ developer: true })
    await expectCode(game.exportFile(), 'corrupt')
  })
})
