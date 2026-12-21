// Playwright-only inspection of committed writes. No test hooks in the game bundle.
export function observeStorage() {
  const put = IDBObjectStore.prototype.put
  window.records = []
  IDBObjectStore.prototype.put = function (row, key) {
    const req = put.call(this, row, key)
    if (this.transaction.db.name === 'restlicht-engine' && this.name === 'entries') {
      const [, , name] = JSON.parse(key)
      if (name.startsWith('restlicht:best:'))
        this.transaction.addEventListener('complete', () =>
          window.records.push({ key: name, value: String(row.value) })
        )
    }
    return req
  }
  window.readStorage = () =>
    new Promise((resolve, reject) => {
      const open = indexedDB.open('restlicht-engine')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('entries')
        const table = tx.objectStore('entries')
        const names = table.getAllKeys()
        const rows = table.getAll()
        tx.oncomplete = () => {
          const result = {}
          names.result.forEach((name, i) => {
            const [game, profile, key] = JSON.parse(name)
            if (game !== 'restlicht' || profile !== 'default') return
            const { value } = rows.result[i]
            result[key] = key.startsWith('restlicht:best:') ? String(value) : value
          })
          resolve(result)
        }
        tx.onabort = () => reject(tx.error)
        db.close()
      }
    })
}
