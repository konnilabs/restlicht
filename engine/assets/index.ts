/** Metadata and decoding belong to the consumer. Keys are stable within this manifest. */
export type Manifest<Id extends string, Descriptor> = Readonly<Record<Id, Descriptor>>
export type Decoder<Id extends string, Descriptor, Value> =
  (descriptor: Descriptor, signal: AbortSignal, id: Id) => Promise<Value>

export interface Lease<Value> {
  readonly ready: Promise<Value>
  dispose(): void
}

interface Entry<Value> {
  controller: AbortController
  references: number
  ready: Promise<Value>
  resident?: { value: Value }
}

/**
 * One pool per application. A lease belongs to one consumer, never to a URL.
 * Identity checks distinguish a late completion from a retry of the same ID.
 */
export class AssetPool<Id extends string, Descriptor, Value> {
  private entries = new Map<Id, Entry<Value>>()
  private closed = false

  constructor(
    private readonly manifest: Manifest<Id, Descriptor>,
    private readonly decode: Decoder<Id, Descriptor, Value>,
    private readonly destroy: (value: Value) => void
  ) {}

  private load(id: Id) {
    if (!Object.hasOwn(this.manifest, id)) throw Error('Unknown asset ID: ' + id)
    const controller = new AbortController()
    const entry: Entry<Value> = {
      controller,
      references: 0,
      ready: Promise.resolve().then(async () => {
        controller.signal.throwIfAborted()
        const value = await this.decode(this.manifest[id], controller.signal, id)
        if (this.entries.get(id) !== entry) {
          this.destroy(value)
          throw Error('Asset released while loading: ' + id)
        }
        entry.resident = { value }
        return value
      }).catch((error: unknown) => {
        if (this.entries.get(id) === entry) this.entries.delete(id)
        throw error
      }),
    }
    this.entries.set(id, entry)
    return entry
  }

  acquire(id: Id): Lease<Value> {
    if (this.closed) throw Error('Asset pool is closed')
    const entry = this.entries.get(id) ?? this.load(id)
    entry.references++
    let released = false
    return {
      ready: entry.ready.then((value) => {
        if (released) throw Error('Asset lease released: ' + id)
        return value
      }),
      dispose: () => {
        if (released) return
        released = true
        if (--entry.references !== 0 || this.entries.get(id) !== entry) return
        this.entries.delete(id)
        if (entry.resident) this.destroy(entry.resident.value)
        else entry.controller.abort()
      },
    }
  }

  stats() {
    let references = 0, loading = 0
    for (const entry of this.entries.values()) {
      references += entry.references
      if (!entry.resident) loading++
    }
    return { entries: this.entries.size, references, loading }
  }

  /** Close admission and cancel outstanding decodes. Live values are still owned by their leases. */
  dispose() {
    if (this.closed) return
    this.closed = true
    for (const [id, entry] of this.entries) {
      if (entry.resident) continue
      this.entries.delete(id)
      entry.controller.abort()
    }
  }
}
