/** Stable error codes. Bridge adapters should translate transport errors to `uncertain` for unacknowledged writes. */
export type StorageCode =
  'conflict' | 'invalid' | 'corrupt' | 'newer' | 'foreign' | 'too-large' | 'quota' | 'unavailable' | 'uncertain'

/** Failure of an entire request, including all of its writes. */
export class StorageFault extends Error {
  constructor(
    readonly code: StorageCode,
    cause?: unknown
  ) {
    super(code, { cause })
    this.name = 'StorageFault'
  }
}

/** Definition registered by the game on the storage host. Only the name crosses the transport. */
export interface StorageKey<T> {
  readonly name: string
  readonly schema: number
  readonly accepts: (value: unknown) => value is T
  readonly migrate?: (value: unknown, fromSchema: number) => T
  readonly policy: 'replace' | 'minimum' | 'patch'
  readonly initial?: T
}

/** One operation inside a batch. Version zero means that the key does not exist. */
export type StorageCommand =
  | { key: string; op: 'read' }
  | { key: string; op: 'save' | 'seed' | 'patch'; value: unknown; expectedVersion?: number }

/** Result of one operation, released to the caller only after the entire transaction commits. */
export interface StorageChange<T = unknown> {
  previous: T | null
  value: T | null
  version: number
  changed: boolean
}

/** Serializable boundary for an app-specific, profile-bound host. A batch is one request. */
export interface StoragePort {
  execute(commands: readonly StorageCommand[]): Promise<StorageChange[]>
}

/** Persisted value. The schema version is independent of the write counter. */
export interface StoredValue {
  schema: number
  version: number
  value: unknown
}

/** Host-side adapter. The synchronous update runs inside the same transaction as the reads. */
export interface TransactionStore {
  run(
    keys: string[],
    write: boolean,
    update: (values: (StoredValue | undefined)[]) => (StoredValue | undefined)[]
  ): Promise<void>
  close?(): void
}

function fault(cause: unknown) {
  if (cause instanceof StorageFault) return cause
  return new StorageFault(
    cause instanceof Error && cause.name === 'QuotaExceededError' ? 'quota' : 'unavailable',
    cause
  )
}

/** Atomic in-memory adapter for tests and explicitly temporary sessions. */
export class MemoryStore implements TransactionStore {
  private rows = new Map<string, StoredValue>()
  async run(keys: string[], write: boolean, update: Parameters<TransactionStore['run']>[2]) {
    const changes = structuredClone(update(keys.map((k) => structuredClone(this.rows.get(k)))))
    if (write)
      changes.forEach((v, i) => {
        if (v) this.rows.set(keys[i], v)
      })
  }
}

/** Browser adapter. Parallel reads and overlapping write transactions are scheduled by IndexedDB across tabs. */
export class IndexedDBStore implements TransactionStore {
  private connection?: Promise<IDBDatabase>
  constructor(private readonly name = 'restlicht-engine') {}

  private open() {
    if (this.connection) return this.connection
    const db = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('entries')
      request.onblocked = () => reject(new StorageFault('unavailable'))
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const handle = request.result
        if (this.connection !== db) {
          handle.close()
          return reject(new StorageFault('unavailable'))
        }
        handle.onversionchange = handle.onclose = () => {
          handle.close()
          if (this.connection === db) this.connection = undefined
        }
        resolve(handle)
      }
    })
    this.connection = db
    db.catch(() => {
      if (this.connection === db) this.connection = undefined
    })
    return db
  }

  /** No async gaps between the last successful read and issuing the writes. */
  async run(keys: string[], write: boolean, update: Parameters<TransactionStore['run']>[2]) {
    const db = await this.open()
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction('entries', write ? 'readwrite' : 'readonly')
      const table = tx.objectStore('entries')
      let failure: unknown
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(failure ?? tx.error)
      const rows: (StoredValue | undefined)[] = new Array(keys.length)
      let pending = keys.length
      keys.forEach((key, index) => {
        const request = table.get(key)
        request.onsuccess = () => {
          rows[index] = request.result
          if (--pending) return
          try {
            const changes = update(rows)
            if (write)
              changes.forEach((v, i) => {
                if (v) table.put(v, keys[i])
              })
          } catch (error) {
            failure = error
            tx.abort()
          }
        }
      })
    })
  }

  /** Releases the connection after any live transactions have settled. */
  close() {
    this.connection?.then(
      (db) => db.close(),
      () => {}
    )
    this.connection = undefined
  }
}

function current(key: StorageKey<unknown>, row: StoredValue | undefined) {
  if (row === undefined) return null
  if (
    !row ||
    !Number.isSafeInteger(row.version) ||
    row.version < 1 ||
    !Number.isSafeInteger(row.schema) ||
    row.schema < 1
  )
    throw new StorageFault('corrupt')
  if (row.schema > key.schema) throw new StorageFault('newer')
  try {
    const value = row.schema === key.schema ? row.value : key.migrate?.(row.value, row.schema)
    if (value != null && key.accepts(value)) return value
  } catch (error) {
    throw new StorageFault('corrupt', error)
  }
  throw new StorageFault('corrupt')
}

function apply(key: StorageKey<unknown>, row: StoredValue | undefined, cmd: StorageCommand): StorageChange {
  const previous = current(key, row)
  const version = row?.version ?? 0
  const unchanged = { previous, value: previous, version, changed: false }
  if (cmd.op === 'read' || (cmd.op === 'seed' && row)) return unchanged
  if (cmd.expectedVersion !== undefined && cmd.expectedVersion !== version) throw new StorageFault('conflict')
  let value = cmd.value
  if (cmd.op === 'patch') {
    const base = previous ?? key.initial
    if (
      key.policy !== 'patch' ||
      !base ||
      typeof base !== 'object' ||
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    )
      throw new StorageFault('invalid')
    value = { ...base, ...value }
  }
  if (value == null || !key.accepts(value)) throw new StorageFault('invalid')
  if (key.policy === 'minimum') {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new StorageFault('invalid')
    if (typeof previous === 'number' && previous <= value) return unchanged
  }
  if (
    row?.schema === key.schema &&
    (previous === value ||
      (cmd.op === 'patch' &&
        previous &&
        typeof previous === 'object' &&
        Object.entries(cmd.value as object).every(
          ([k, v]) => Object.hasOwn(previous, k) && Reflect.get(previous, k) === v
        )))
  ) {
    return unchanged
  }
  return { previous, value, version: version + 1, changed: true }
}

/** Profile-scoped transaction owner. Bind this on the trusted side of a desktop or server bridge. */
export class DatabaseManager implements StoragePort {
  private keys = new Map<string, StorageKey<unknown>>()

  constructor(
    private readonly store: TransactionStore,
    private readonly gameId: string,
    private readonly profile = 'default'
  ) {}

  /** Allow a typed key, including a key derived from a verified level catalog. */
  register<T>(key: StorageKey<T>) {
    if (
      typeof key.name !== 'string' ||
      !key.name ||
      !Number.isSafeInteger(key.schema) ||
      key.schema < 1 ||
      this.keys.has(key.name)
    ) {
      throw new StorageFault('invalid')
    }
    this.keys.set(key.name, key)
    return key
  }

  /** Validate against registered keys. Every key may appear at most once in a batch. */
  async execute(commands: readonly StorageCommand[]): Promise<StorageChange[]> {
    if (!Array.isArray(commands)) throw new StorageFault('invalid')
    if (!commands.length) return []
    let requests: readonly StorageCommand[]
    try {
      requests = structuredClone(commands)
    } catch (error) {
      throw new StorageFault('invalid', error)
    }
    const keys = requests.map((c) => {
      const key = this.keys.get(c?.key)
      if (!key || !['read', 'save', 'patch', 'seed'].includes(c.op)) throw new StorageFault('invalid')
      return key
    })
    if (new Set(keys).size !== keys.length) throw new StorageFault('invalid')
    const names = keys.map((k) => JSON.stringify([this.gameId, this.profile, k.name]))
    let result: StorageChange[] = []
    try {
      await this.store.run(
        names,
        requests.some((c) => c.op !== 'read'),
        (rows) => {
          result = requests.map((cmd, i) => apply(keys[i], rows[i], cmd))
          return result.map(({ changed, version, value }, i) =>
            changed ? { schema: keys[i].schema, version, value } : undefined
          )
        }
      )
    } catch (error) {
      throw fault(error)
    }
    return result
  }

  /** Close after releasing this instance's consumers. */
  close() {
    this.store.close?.()
  }
}
