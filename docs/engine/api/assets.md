---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/assets"
source: "engine/assets/index.ts"
exports: ["AssetPool","Decoder","Lease","Manifest"]
---

# Gemeinsam genutzte Ressourcen

[Modulübersicht](README.md) · [Quellcode](../../../engine/assets/index.ts)

Ein AssetPool lebt für eine App. Der Decoder erhält Beschreibung, AbortSignal und stabile ID. acquire liefert pro Nutzer eine Lease. Erst ready abwarten, Fehler behandeln und jede Lease in finally freigeben. Die letzte Freigabe beendet ausstehende Arbeit oder ruft den Destruktor auf. stats zeigt Einträge, Referenzen und Ladevorgänge. dispose sperrt neue Anfragen.

## Beispiel

```ts
import { AssetPool } from '@engine/assets'
const pool = new AssetPool({ sample: 'Licht' },
  async (text: string) => new TextEncoder().encode(text), () => {})
const lease = pool.acquire('sample')
try { console.log((await lease.ready).byteLength) }
finally { lease.dispose(); pool.dispose() }
```

## Öffentliche Signaturen

### index.d.ts

```ts
/** Vom Spiel gepflegte Zuordnung stabiler Asset-IDs zu Ladebeschreibungen. */
export type Manifest<Id extends string, Descriptor> = Readonly<Record<Id, Descriptor>>;
/**
 * Lädt und dekodiert einen Eintrag. Das Signal an abbrechbare Ladevorgänge
 * weiterreichen und bei Fehlern selbst aufräumen, solange kein Wert zurückgegeben wurde.
 */
export type Decoder<Id extends string, Descriptor, Value> = (descriptor: Descriptor, signal: AbortSignal, id: Id) => Promise<Value>;
/** Nutzungsrecht für genau einen Verbraucher. So lange halten, wie dieser den Wert verwendet. */
export interface Lease<Value> {
    /** Liefert den geteilten Wert oder lehnt bei Ladefehler, Abbruch oder vorzeitiger Freigabe ab. */
    readonly ready: Promise<Value>;
    /** Gibt nur diese Referenz frei. Wiederholte Aufrufe bleiben wirkungslos. */
    dispose(): void;
}
/**
 * Teilt pro Anwendung einen Ladevorgang und dessen Ergebnis je ID.
 * Die letzte Freigabe bricht einen laufenden Auftrag ab oder zerstört den
 * geladenen Wert. Verspätete Ergebnisse werden getrennt von neuen Versuchen entsorgt.
 */
export declare class AssetPool<Id extends string, Descriptor, Value> {
    /**
     * @param manifest Während der Lebensdauer des Pools unverändert lassen.
     * @param decode Lädt beim ersten Zugriff auf eine ID.
     * @param destroy Gibt einen vollständig geladenen Wert synchron frei.
     */
    constructor(manifest: Manifest<Id, Descriptor>, decode: Decoder<Id, Descriptor, Value>, destroy: (value: Value) => void);
    /**
     * Reserviert eine Referenz. ready abwarten, Ladefehler behandeln und die
     * Referenz nach der letzten Nutzung freigeben. Fehlgeschlagene Ladevorgänge
     * lassen sich mit einem neuen acquire() wiederholen.
     * @throws Synchron bei unbekannter ID oder geschlossenem Pool.
     */
    acquire(id: Id): Lease<Value>;
    /** Momentaufnahme der IDs im Pool, ihrer Referenzen und der noch ladenden IDs. */
    stats(): {
        entries: number;
        references: number;
        loading: number;
    };
    /** Sperrt neue Anfragen und bricht offene Aufträge ab. Bestehende Nutzer geladener Werte behalten ihre Leases. */
    dispose(): void;
}
```
