import { StorageFault } from './dbm'

/** Game-specific part of a portable file, shared by all targets. */
export interface SaveFormat<T> {
  gameId: string
  schemaVersion: number
  maxBytes: number
  accepts: (data: unknown) => data is T
  migrate?: (data: unknown, fromSchema: number) => T
}

const format = 'restlicht-engine-save'
const formatVersion = 1

/** Serialize the validated payload to a platform-neutral UTF-8 envelope. */
export function encodeSave<T>(codec: SaveFormat<T>, data: NoInfer<T>): Uint8Array<ArrayBuffer> {
  if (!codec.accepts(data)) throw new StorageFault('invalid')
  const { gameId, schemaVersion } = codec
  const bytes = new TextEncoder().encode(JSON.stringify({ format, formatVersion, gameId, schemaVersion, data }))
  if (bytes.length > codec.maxBytes) throw new StorageFault('too-large')
  return bytes
}

/** Parse and migrate a file in memory. Never writes to storage. */
export function decodeSave<T>(codec: SaveFormat<T>, bytes: Uint8Array): T {
  if (bytes.length > codec.maxBytes) throw new StorageFault('too-large')
  try {
    const file = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (file?.format === format && Number.isSafeInteger(file.formatVersion) && file.formatVersion > formatVersion)
      throw new StorageFault('newer')
    if (
      file?.format !== format ||
      file.formatVersion !== formatVersion ||
      !Number.isSafeInteger(file.schemaVersion) ||
      file.schemaVersion < 1 ||
      Object.keys(file).length !== 5 ||
      !Object.hasOwn(file, 'data')
    )
      throw new StorageFault('invalid')
    if (file.gameId !== codec.gameId) throw new StorageFault('foreign')
    if (file.schemaVersion > codec.schemaVersion) throw new StorageFault('newer')
    const data =
      file.schemaVersion === codec.schemaVersion ? file.data : codec.migrate?.(file.data, file.schemaVersion)
    if (!codec.accepts(data)) throw new StorageFault('invalid')
    return data
  } catch (error) {
    if (error instanceof StorageFault) throw error
    throw new StorageFault('invalid', error)
  }
}
