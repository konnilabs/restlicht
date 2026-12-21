import {
  DatabaseManager,
  GameStorage,
  IndexedDBStore,
  StorageFault,
  decodeSave,
  encodeSave,
  type SaveFormat,
  type StorageCommand,
  type StorageKey,
  type StoragePort,
} from '@engine/storage'
import { bestTime, scoreKey, type Game } from './sim'
import type { CatalogEntry } from './campaign'
import type { Level, Options } from './types'
import { preferences, settingsKey, sliders } from './options'

type Identity =
  | { type: 'campaign'; levelId: string; revision: string }
  | { type: 'classic'; levelId: string; seed: number; version: number }
type Score = Identity & { timeMs: number }
type Data = { settings?: Partial<Options>; bestTimes: Score[] }
type Definition = { id: Identity; key: StorageKey<number> }
type Entry = Level | CatalogEntry
const known = ['quality', 'calm', 'sound', 'footsteps', 'developer', ...Object.keys(sliders)]
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const validTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0

function settings(v: unknown): v is Partial<Options> {
  if (!record(v)) return false
  return Object.entries(v).every(([k, value]) => {
    if (!known.includes(k)) return false
    if (k === 'quality') return typeof value === 'string' && ['Sparsam', 'Hoch', 'Ultra'].includes(value)
    if (Object.hasOwn(sliders, k)) {
      const { min, max } = sliders[k as keyof typeof sliders]
      return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    }
    return typeof value === 'boolean'
  })
}

function identify(level: Entry): Identity {
  const item = 'revision' in level ? level : level.campaign
  return item
    ? { type: 'campaign', levelId: item.id, revision: item.revision }
    : { type: 'classic', levelId: level.id, seed: level.seed, version: level.version }
}

function scoreId(s: Identity) {
  return s.type === 'campaign'
    ? 'campaign:' + s.levelId + ':' + s.revision
    : 'classic:' + s.levelId + ':' + s.seed + ':' + s.version
}

function score(v: unknown): v is Score {
  if (!record(v) || !validTime(v.timeMs) || typeof v.levelId !== 'string') return false
  const size = Object.keys(v).length
  if (v.type === 'campaign')
    return (
      size === 4 &&
      /^(office|airport|tunnels)-\d{2}$/.test(v.levelId) &&
      typeof v.revision === 'string' &&
      /^[a-f0-9]{16}$/.test(v.revision)
    )
  return (
    v.type === 'classic' &&
    size === 5 &&
    /^(office|airport|tunnels)$/.test(v.levelId) &&
    Number.isSafeInteger(v.seed) &&
    Number.isSafeInteger(v.version)
  )
}

export const fileFormat: SaveFormat<Data> = {
  gameId: 'restlicht',
  schemaVersion: 1,
  maxBytes: 1024 * 1024,
  accepts(v): v is Data {
    if (!record(v) || !Object.keys(v).every((k) => k === 'settings' || k === 'bestTimes')) return false
    return (
      (v.settings === undefined || settings(v.settings)) &&
      Array.isArray(v.bestTimes) &&
      v.bestTimes.every(score) &&
      new Set(v.bestTimes.map(scoreId)).size === v.bestTimes.length
    )
  },
}

export type Preview = {
  data: Data
  settingsVersion: number
  fresh: number
  faster: number
  kept: number
  skipped: number
}

export function storageMessage(error: unknown): string {
  if (!(error instanceof StorageFault)) return 'Die Datei konnte nicht gelesen werden.'
  return {
    conflict: 'Einstellungen wurden in einem anderen Fenster geändert. Bitte die Vorschau erneut prüfen.',
    foreign: 'Diese Datei gehört zu einem anderen Spiel.',
    invalid: 'Die Datei ist unvollständig oder hat ein unbekanntes Format.',
    newer: 'Diese Daten brauchen eine neuere Spielversion.',
    'too-large': 'Die Datei ist größer als 1 MiB.',
    quota: 'Der Gerätespeicher ist voll.',
    corrupt: 'Die gespeicherten Daten sind beschädigt und bleiben unverändert.',
    unavailable: 'Der Gerätespeicher ist nicht verfügbar.',
    uncertain: 'Die Bestätigung fehlt. Bitte den Speicherstand neu laden.',
  }[error.code]
}

// Only selected, validated legacy values enter the new store. Never enumerate or clear unrelated keys.
function legacyTime(key: string) {
  try {
    const ms = Number(window.localStorage.getItem(key))
    return validTime(ms) ? ms : null
  } catch {
    return null
  }
}

/** Per-application storage. UI and simulation use a synchronous score snapshot, never database calls. */
export class Progress {
  private entries = new Map<string, Definition>()
  private scores = new Map<string, number>()
  private storage: GameStorage
  private optionsKey: StorageKey<Options>
  private pending = new Set<Promise<void>>()
  warning = ''

  constructor(
    private host = new DatabaseManager(new IndexedDBStore(), fileFormat.gameId),
    port: StoragePort = host
  ) {
    this.storage = new GameStorage(port)
    this.optionsKey = host.register({
      name: settingsKey,
      schema: 1,
      policy: 'patch',
      accepts: (v): v is Options => settings(v) && Object.keys(v).length === known.length,
    })
  }

  private fail(error: unknown) {
    this.warning = storageMessage(error) + ' Änderungen gelten möglicherweise nur für diese Sitzung.'
  }

  async initialize(existing = preferences()) {
    try {
      return (await this.storage.seed(this.optionsKey, existing)).value ?? existing
    } catch (error) {
      this.fail(error)
      return existing
    }
  }

  async levels(items: Entry[]) {
    await Promise.all(
      items.map(async (level) => {
        const id = identify(level)
        const name = scoreKey(level)
        if (this.entries.has(scoreId(id))) return
        const key = this.host.register({ name, schema: 1, policy: 'minimum', accepts: validTime })
        this.entries.set(scoreId(id), { key, id })
        const old = legacyTime(name)
        try {
          const value = old === null ? await this.storage.load(key) : (await this.storage.seed(key, old)).value
          if (value !== null) this.remember(name, value)
        } catch (error) {
          this.fail(error)
          if (old !== null) this.remember(name, old)
        }
      })
    )
  }

  private remember(key: string, value: number) {
    this.scores.set(key, Math.min(this.scores.get(key) ?? Infinity, value))
  }

  readonly session = {
    getItem: (key: string) => this.scores.get(key)?.toString() ?? null,
    setItem: (key: string, value: string) => this.remember(key, Number(value)),
  }

  best = (level: Entry) => bestTime(level, this.session)

  private track(task: Promise<void>) {
    const done = task.catch((error) => this.fail(error)).finally(() => this.pending.delete(done))
    this.pending.add(done)
    return done
  }

  patch(changes: Partial<Options>) {
    return this.track(this.storage.patch(this.optionsKey, changes).then(() => {}))
  }

  // Settle only this run. An old answer never mutates the next game's state.
  finish(game: Game) {
    const { key } = this.entries.get(scoreId(identify(game.level)))!
    const ms = game.elapsed
    return this.track(
      this.storage.save(key, ms).then(({ previous, value, changed }) => {
        this.remember(key.name, value!)
        game.previousBest = previous
        game.best = this.best(game.level)
        game.record = changed && game.best === ms
      })
    )
  }

  private async snapshot() {
    await Promise.all(this.pending)
    const entries = [...this.entries.values()]
    const [saved, ...records] = await this.storage.transaction(
      [this.optionsKey, ...entries.map((e) => e.key)].map((k) => ({ key: k.name, op: 'read' }))
    )
    if (!saved.value) throw new StorageFault('unavailable')
    const data: Data = {
      settings: saved.value as Options,
      bestTimes: records.flatMap((r, i) => (validTime(r.value) ? [{ ...entries[i].id, timeMs: r.value }] : [])),
    }
    return { data, version: saved.version }
  }

  async exportFile() {
    return encodeSave(fileFormat, (await this.snapshot()).data)
  }

  async preview(bytes: Uint8Array): Promise<Preview> {
    const data = decodeSave(fileFormat, bytes)
    const snapshot = await this.snapshot()
    const preview = { data, settingsVersion: snapshot.version, fresh: 0, faster: 0, kept: 0, skipped: 0 }
    for (const item of data.bestTimes) {
      const id = scoreId(item)
      const previous = snapshot.data.bestTimes.find((s) => scoreId(s) === id)
      if (!this.entries.has(id)) preview.skipped++
      else if (!previous) preview.fresh++
      else if (item.timeMs < previous.timeMs) preview.faster++
      else preview.kept++
    }
    // A catalog arriving after the preview must not silently expand the confirmed selection.
    data.bestTimes = data.bestTimes.filter((s) => this.entries.has(scoreId(s)))
    return preview
  }

  async confirm(preview: Preview, takeSettings: boolean) {
    const { data, settingsVersion } = preview
    const commands: StorageCommand[] = []
    for (const item of data.bestTimes) {
      const entry = this.entries.get(scoreId(item))
      if (entry) commands.push({ op: 'save', key: entry.key.name, value: item.timeMs })
    }
    const changeOptions = takeSettings && data.settings !== undefined
    if (changeOptions)
      commands.push({
        op: 'patch',
        key: this.optionsKey.name,
        value: data.settings,
        expectedVersion: settingsVersion,
      })
    const results = await this.storage.transaction(commands)
    const options = changeOptions ? (results.pop()!.value as Options) : undefined
    results.forEach((result, i) => this.remember(commands[i].key, result.value as number))
    return { options, changed: results.filter((r) => r.changed).length }
  }

  close() {
    void Promise.all(this.pending).then(() => this.host.close())
  }
}
