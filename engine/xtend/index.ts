import { createStore, render, schedule, type XTendDescriptor } from '@ccslabs/xtend'
/** Initialisiert den XTend-Host. Vor dem ersten mount() auf die erfolgreiche Auflösung warten. */
export { readyXTend } from '@ccslabs/xtend'
/** Deklarativer XTend-Baum, den die Ansicht aus ihrem Anzeigestand ableitet. */
export type Descriptor = XTendDescriptor

type Options<S> = {
  /** Kennung für die geplanten XTend-Aufträge dieser Ansicht. */
  name: string
  /** Läuft nach einem vollständigen Aufbau mit dessen Anzeigestand. */
  afterPaint?: (state: S) => void
  /** Optionaler CSS-Selektor innerhalb von root für einzelne Textänderungen. */
  textTarget?: string
}

// Only plain, immutable display projections belong here, never a scene or game instance.
function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equal(Reflect.get(a, k), Reflect.get(b, k)))
  )
}

// The pinned build declares a cancellation function. In kernel mode the public
// scheduler instead returns a task handle. Both represent an owned subscription.
function cancelTask(task: unknown) {
  if (typeof task === 'function') task()
  else if (task && typeof task === 'object' && 'cancel' in task && typeof task.cancel === 'function') task.cancel()
}

/**
 * Bindet einen XTend-Store an root und plant die erste Ausgabe. initial und
 * spätere Änderungen enthalten einfache, unveränderliche Anzeigedaten ohne
 * Zyklen. descriptor übersetzt den Stand für einen vollständigen Neuaufbau.
 *
 * get() liefert den zuletzt eingereichten Stand, auch vor der DOM-Aktualisierung.
 * set(patch, draw) ersetzt geänderte Felder der obersten Ebene. Mit draw=false
 * fordert die Änderung keinen neuen Gesamtaufbau an. text(label) aktualisiert
 * bei gesetztem textTarget den Text. Gleiche Werte lösen keine Publikation aus.
 *
 * listen(dispatch) delegiert Klicks über data-act und gibt eine Abmeldefunktion
 * zurück. stats() zählt aktive Store-Abos und Modell- oder Textpublikationen.
 * dispose() beendet Listener, Abonnement und offene Aufträge und leert root.
 */
export function mount<S extends object>(
  root: HTMLElement,
  initial: S,
  descriptor: (state: S) => Descriptor,
  options: Options<S>
) {
  const store = createStore<{ model: S; label: string }>({
    states: [
      { id: 'model', type: 'object', initial },
      { id: 'label', type: 'string', initial: '' },
    ],
  })
  // Kernel publications are deferred. Compose synchronous patches against the
  // latest submitted projection, never against a stale committed snapshot.
  let latest = initial
  let latestLabel = ''
  const get = () => latest
  const lifetime = new AbortController()
  let dirty = true,
    pending = false,
    publications = 0
  let cancel: unknown
  let after: unknown
  const disposed = () => lifetime.signal.aborted
  function notify() {
    if (pending || disposed()) return
    pending = true
    cancel = schedule(
      () => {
        cancel = undefined
        pending = false
        if (disposed()) return
        if (dirty) {
          dirty = false
          const state = store.getState('model')
          const focus = root.contains(document.activeElement) && document.activeElement?.getAttribute('data-act')
          render(root, descriptor(state))
          cancelTask(after)
          after = schedule(
            () => {
              after = undefined
              if (disposed()) return
              options.afterPaint?.(state)
              if (focus)
                root
                  .querySelector<HTMLElement>('[data-act="' + CSS.escape(focus) + '"]')
                  ?.focus({ preventScroll: true })
            },
            { endpointName: options.name + '.mount', scope: 'game', kind: 'after_paint' }
          )
        } else if (options.textTarget) {
          const node = root.querySelector(options.textTarget)
          if (node) render(node, { type: 'text', text: store.getState('label') })
        }
      },
      { endpointName: options.name + '.shell', scope: 'game' }
    )
  }
  const unsubscribe = store.subscribe(notify)
  notify()
  return {
    get,
    set(patch: Partial<S>, draw = true) {
      if (disposed()) return
      const state = get()
      const changed: Partial<S> = {}
      for (const key of Object.keys(patch) as (keyof S)[]) {
        if (!equal(state[key], patch[key])) changed[key] = patch[key]
      }
      if (!Object.keys(changed).length) return
      dirty ||= draw
      publications++
      latest = { ...state, ...changed }
      store.patchState('model', changed as S extends Record<string, unknown> ? Partial<S> : never)
    },
    text(label: string) {
      if (disposed() || !options.textTarget || latestLabel === label) return
      publications++
      latestLabel = label
      store.setState('label', label)
    },
    listen(dispatch: (action: string) => void) {
      const onClick = (event: Event) => {
        const id = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act
        if (id) dispatch(id)
      }
      root.addEventListener('click', onClick, { signal: lifetime.signal })
      return () => root.removeEventListener('click', onClick)
    },
    stats: () => ({ subscriptions: Number(!disposed()), publications }),
    dispose() {
      if (disposed()) return
      lifetime.abort()
      unsubscribe()
      cancelTask(cancel)
      cancelTask(after)
      root.replaceChildren()
    },
  }
}
