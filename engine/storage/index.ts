/** Optional, profile-scoped persistence. No browser APIs are touched on import. */
export { DatabaseManager, IndexedDBStore, MemoryStore, StorageFault } from './dbm'
export type {
  StorageCode,
  StorageKey,
  StorageCommand,
  StorageChange,
  StoragePort,
  StoredValue,
  TransactionStore,
} from './dbm'
export { GameStorage } from './stm'
export { encodeSave, decodeSave, type SaveFormat } from './transfer'
