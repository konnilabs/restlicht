import { StorageFault, type StoragePort, type StorageChange, type StorageCommand, type StorageKey } from './dbm'

/** Typed game-facing storage client. Only data and commands are sent over the host boundary. */
export class GameStorage {
  private uncertain = new Set<string>()
  constructor(private readonly host: StoragePort) {}

  /** One snapshot or one atomic write batch. Unacknowledged writes require a fresh read before retrying. */
  async transaction(commands: readonly StorageCommand[]) {
    const writes = commands.filter((c) => c.op !== 'read')
    // Only a read requested after a lost acknowledgement can resolve that uncertainty.
    const rechecks = commands.filter((c) => c.op === 'read' && this.uncertain.has(c.key))
    if (writes.some((c) => this.uncertain.has(c.key))) throw new StorageFault('uncertain')
    try {
      const result = await this.host.execute(commands)
      rechecks.forEach((c) => this.uncertain.delete(c.key))
      return result
    } catch (error) {
      const failure =
        error instanceof StorageFault ? error : new StorageFault(writes.length ? 'uncertain' : 'unavailable', error)
      if (failure.code === 'uncertain') writes.forEach((c) => this.uncertain.add(c.key))
      throw failure
    }
  }

  private async one<T>(key: StorageKey<T>, cmd: StorageCommand): Promise<StorageChange<T>> {
    const [result] = await this.transaction([cmd])
    if (
      !result ||
      (result.value !== null && !key.accepts(result.value)) ||
      (result.previous !== null && !key.accepts(result.previous))
    )
      throw new StorageFault('corrupt')
    return result as StorageChange<T>
  }

  /** Read the value together with its revision for optimistic concurrency. */
  read<T>(key: StorageKey<T>) {
    return this.one(key, { key: key.name, op: 'read' })
  }

  /** A missing value is null. All failures reject with StorageFault. */
  async load<T>(key: StorageKey<T>): Promise<T | null> {
    return (await this.read(key)).value
  }

  /** Save under the key's policy, optionally only if the stored revision still matches. */
  save<T>(key: StorageKey<T>, value: NoInfer<T>, expectedVersion?: number) {
    return this.one(key, { key: key.name, op: 'save', value, expectedVersion })
  }

  /** Merge a subset of a flat record with the latest stored value, not with a cached snapshot. */
  patch<T extends object>(key: StorageKey<T>, value: Partial<NoInfer<T>>, expectedVersion?: number) {
    return this.one(key, { key: key.name, op: 'patch', value, expectedVersion })
  }

  /** Initialize only a missing record, e.g. on first migration from an older browser store. */
  seed<T>(key: StorageKey<T>, value: NoInfer<T>) {
    return this.one(key, { key: key.name, op: 'seed', value })
  }
}
