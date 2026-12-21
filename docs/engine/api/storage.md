---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/storage"
source: "engine/storage/index.ts"
exports: ["DatabaseManager","GameStorage","IndexedDBStore","MemoryStore","SaveFormat","StorageChange","StorageCode","StorageCommand","StorageFault","StorageKey","StoragePort","StoredValue","TransactionStore","decodeSave","encodeSave"]
---

# Speichern, Laden und Datentransfer

[Modulübersicht](README.md) · [Quellcode](../../../engine/storage/index.ts)

GameStorage kapselt Speicherzugriffe pro Spiel und Profil. DatabaseManager validiert registrierte Schlüssel und führt einen Stapel atomar aus. Das Beispiel verwendet flüchtigen Speicher. Für die PWA dient IndexedDBStore als Adapter. Nach einer unsicheren Bestätigung den Wert neu lesen. encodeSave und decodeSave verwenden ein versioniertes Format. [Importregeln und Fehlerfälle](../storage.md) erläutern die Spielintegration.

## Beispiel

```ts
import { DatabaseManager, GameStorage, MemoryStore } from '@engine/storage'
const host = new DatabaseManager(new MemoryStore(), 'demo')
const time = host.register<number>({ name: 'time', schema: 1, policy: 'minimum',
  accepts: (value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0 })
const storage = new GameStorage(host)
await storage.save(time, 48000)
console.log(await storage.load(time))
host.close()
```

## Öffentliche Signaturen

### dbm.d.ts

```ts
/** Stable error codes. Bridge adapters should translate transport errors to `uncertain` for unacknowledged writes. */
export type StorageCode = 'conflict' | 'invalid' | 'corrupt' | 'newer' | 'foreign' | 'too-large' | 'quota' | 'unavailable' | 'uncertain';
/** Failure of an entire request, including all of its writes. */
export declare class StorageFault extends Error {
    readonly code: StorageCode;
    constructor(code: StorageCode, cause?: unknown);
}
/** Definition registered by the game on the storage host. Only the name crosses the transport. */
export interface StorageKey<T> {
    readonly name: string;
    readonly schema: number;
    readonly accepts: (value: unknown) => value is T;
    readonly migrate?: (value: unknown, fromSchema: number) => T;
    readonly policy: 'replace' | 'minimum' | 'patch';
    readonly initial?: T;
}
/** One operation inside a batch. Version zero means that the key does not exist. */
export type StorageCommand = {
    key: string;
    op: 'read';
} | {
    key: string;
    op: 'save' | 'seed' | 'patch';
    value: unknown;
    expectedVersion?: number;
};
/** Result of one operation, released to the caller only after the entire transaction commits. */
export interface StorageChange<T = unknown> {
    previous: T | null;
    value: T | null;
    version: number;
    changed: boolean;
}
/** Serializable boundary for an app-specific, profile-bound host. A batch is one request. */
export interface StoragePort {
    execute(commands: readonly StorageCommand[]): Promise<StorageChange[]>;
}
/** Persisted value. The schema version is independent of the write counter. */
export interface StoredValue {
    schema: number;
    version: number;
    value: unknown;
}
/** Host-side adapter. The synchronous update runs inside the same transaction as the reads. */
export interface TransactionStore {
    run(keys: string[], write: boolean, update: (values: (StoredValue | undefined)[]) => (StoredValue | undefined)[]): Promise<void>;
    close?(): void;
}
/** Atomic in-memory adapter for tests and explicitly temporary sessions. */
export declare class MemoryStore implements TransactionStore {
    run(keys: string[], write: boolean, update: Parameters<TransactionStore['run']>[2]): Promise<void>;
}
/** Browser adapter. Parallel reads and overlapping write transactions are scheduled by IndexedDB across tabs. */
export declare class IndexedDBStore implements TransactionStore {
    constructor(name?: string);
    /** No async gaps between the last successful read and issuing the writes. */
    run(keys: string[], write: boolean, update: Parameters<TransactionStore['run']>[2]): Promise<void>;
    /** Releases the connection after any live transactions have settled. */
    close(): void;
}
/** Profile-scoped transaction owner. Bind this on the trusted side of a desktop or server bridge. */
export declare class DatabaseManager implements StoragePort {
    constructor(store: TransactionStore, gameId: string, profile?: string);
    /** Allow a typed key, including a key derived from a verified level catalog. */
    register<T>(key: StorageKey<T>): StorageKey<T>;
    /** Validate against registered keys. Every key may appear at most once in a batch. */
    execute(commands: readonly StorageCommand[]): Promise<StorageChange[]>;
    /** Close after releasing this instance's consumers. */
    close(): void;
}
```

### stm.d.ts

```ts
import { type StoragePort, type StorageChange, type StorageCommand, type StorageKey } from './dbm';
/** Typed game-facing storage client. Only data and commands are sent over the host boundary. */
export declare class GameStorage {
    constructor(host: StoragePort);
    /** One snapshot or one atomic write batch. Unacknowledged writes require a fresh read before retrying. */
    transaction(commands: readonly StorageCommand[]): Promise<StorageChange<unknown>[]>;
    /** Read the value together with its revision for optimistic concurrency. */
    read<T>(key: StorageKey<T>): Promise<StorageChange<T>>;
    /** A missing value is null. All failures reject with StorageFault. */
    load<T>(key: StorageKey<T>): Promise<T | null>;
    /** Save under the key's policy, optionally only if the stored revision still matches. */
    save<T>(key: StorageKey<T>, value: NoInfer<T>, expectedVersion?: number): Promise<StorageChange<T>>;
    /** Merge a subset of a flat record with the latest stored value, not with a cached snapshot. */
    patch<T extends object>(key: StorageKey<T>, value: Partial<NoInfer<T>>, expectedVersion?: number): Promise<StorageChange<T>>;
    /** Initialize only a missing record, e.g. on first migration from an older browser store. */
    seed<T>(key: StorageKey<T>, value: NoInfer<T>): Promise<StorageChange<T>>;
}
```

### transfer.d.ts

```ts
/** Game-specific part of a portable file, shared by all targets. */
export interface SaveFormat<T> {
    gameId: string;
    schemaVersion: number;
    maxBytes: number;
    accepts: (data: unknown) => data is T;
    migrate?: (data: unknown, fromSchema: number) => T;
}
/** Serialize the validated payload to a platform-neutral UTF-8 envelope. */
export declare function encodeSave<T>(codec: SaveFormat<T>, data: NoInfer<T>): Uint8Array<ArrayBuffer>;
/** Parse and migrate a file in memory. Never writes to storage. */
export declare function decodeSave<T>(codec: SaveFormat<T>, bytes: Uint8Array): T;
```
