/** Vom Spiel gepflegte Zuordnung stabiler Asset-IDs zu Ladebeschreibungen. */
export type Manifest<Id extends string, Descriptor> = Readonly<Record<Id, Descriptor>>
/**
 * Lädt und dekodiert einen Eintrag. Das Signal an abbrechbare Ladevorgänge
 * weiterreichen und bei Fehlern selbst aufräumen, solange kein Wert zurückgegeben wurde.
 */
export type Decoder<Id extends string, Descriptor, Value> =
  (descriptor: Descriptor, signal: AbortSignal, id: Id) => Promise<Value>

/** Nutzungsrecht für genau einen Verbraucher. So lange halten, wie dieser den Wert verwendet. */
export interface Lease<Value> {
  /** Liefert den geteilten Wert oder lehnt bei Ladefehler, Abbruch oder vorzeitiger Freigabe ab. */
  readonly ready: Promise<Value>
  /** Gibt nur diese Referenz frei. Wiederholte Aufrufe bleiben wirkungslos. */
  dispose(): void
}

interface Entry<Value> {
  controller: AbortController
  references: number
  ready: Promise<Value>
  resident?: { value: Value }
}

/**
 * Teilt pro Anwendung einen Ladevorgang und dessen Ergebnis je ID.
 * Die letzte Freigabe bricht einen laufenden Auftrag ab oder zerstört den
 * geladenen Wert. Verspätete Ergebnisse werden getrennt von neuen Versuchen entsorgt.
 */
export class AssetPool<Id extends string, Descriptor, Value> {
  private entries = new Map<Id, Entry<Value>>()
  private closed = false

  /**
   * @param manifest Während der Lebensdauer des Pools unverändert lassen.
   * @param decode Lädt beim ersten Zugriff auf eine ID.
   * @param destroy Gibt einen vollständig geladenen Wert synchron frei.
   */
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

  /**
   * Reserviert eine Referenz. ready abwarten, Ladefehler behandeln und die
   * Referenz nach der letzten Nutzung freigeben. Fehlgeschlagene Ladevorgänge
   * lassen sich mit einem neuen acquire() wiederholen.
   * @throws Synchron bei unbekannter ID oder geschlossenem Pool.
   */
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

  /** Momentaufnahme der IDs im Pool, ihrer Referenzen und der noch ladenden IDs. */
  stats() {
    let references = 0, loading = 0
    for (const entry of this.entries.values()) {
      references += entry.references
      if (!entry.resident) loading++
    }
    return { entries: this.entries.size, references, loading }
  }

  /** Sperrt neue Anfragen und bricht offene Aufträge ab. Bestehende Nutzer geladener Werte behalten ihre Leases. */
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
