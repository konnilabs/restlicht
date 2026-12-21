import { StorageFault } from '@engine/storage'
import { fileFormat, storageMessage, type Progress } from './storage'
import type { Options } from './types'
import type { createUI } from './ui'

/** Browser file picker and download. The codec and transaction logic live below this boundary. */
export function transferActions(
  ui: ReturnType<typeof createUI>,
  progress: Progress,
  apply: (options: Options) => void,
  signal: AbortSignal
) {
  let selected: Uint8Array | undefined
  function back() {
    selected = undefined
    ui.set({ transfer: null })
  }
  async function perform(task: () => Promise<void>) {
    ui.set({ transfer: { message: 'Daten werden geprüft …', busy: true } })
    try {
      await task()
    } catch (error) {
      ui.set({ transfer: { message: storageMessage(error) } })
    }
  }
  async function download() {
    const bytes = await progress.exportFile()
    if (signal.aborted) return
    const a = document.createElement('a')
    a.download = 'restlicht.json'
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/json' }))
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 15000)
    ui.set({ transfer: { message: 'Export der bestätigten Daten gestartet.' } })
  }
  function choose() {
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.json,application/json'
    picker.onchange = () => {
      const file = picker.files?.[0]
      if (!file || signal.aborted || !ui.get().transfer) return
      void perform(async () => {
        if (file.size > fileFormat.maxBytes) throw new StorageFault('too-large')
        selected = new Uint8Array(await file.arrayBuffer())
        const preview = await progress.preview(selected)
        ui.set({ transfer: { preview, message: 'Die Vorschau verändert noch keine Daten.' } })
      })
    }
    picker.click()
  }

  return (action: string) => {
    const state = ui.get().transfer
    if (!state && action !== 'data') return false
    if (state?.busy) return true
    switch (action) {
      case 'data':
        if (!ui.get().entries.length) {
          ui.set({
            transfer: {
              message: 'Ohne geladenen Katalog können nur die Klassiker und Einstellungen übertragen werden.',
            },
          })
          break
        }
      // fall through
      case 'cancelData':
        selected = undefined
        ui.set({ transfer: { message: '' } })
        break
      case 'backData':
        back()
        break
      case 'exportData':
        void perform(download)
        break
      case 'importData':
        choose()
        break
      case 'takeSettings':
        if (state?.preview) ui.set({ transfer: { ...state, takeSettings: !state.takeSettings } })
        break
      case 'applyData': {
        const preview = state?.preview
        if (!preview) break
        void perform(async () => {
          try {
            const result = await progress.confirm(preview, !!state.takeSettings)
            if (signal.aborted) return
            if (result.options) apply(result.options)
            selected = undefined
            const changed =
              result.changed === 1
                ? 'Eine Bestzeit wurde aktualisiert.'
                : result.changed + ' Bestzeiten wurden aktualisiert.'
            ui.set({ transfer: { message: 'Import abgeschlossen. ' + changed } })
          } catch (error) {
            if (!(error instanceof StorageFault && error.code === 'conflict' && selected)) throw error
            const refreshed = await progress.preview(selected)
            ui.set({ transfer: { preview: refreshed, message: storageMessage(error) } })
          }
        })
        break
      }
    }
    return true
  }
}
