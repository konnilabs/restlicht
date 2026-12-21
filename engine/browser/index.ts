/**
 * Erstellt das Browser-System für die Bildschleife. Als letztes System der
 * Runtime registrieren und genau einmal starten. Der Host ruft target.frame
 * auch in Pause mit dem Zeitstempel von requestAnimationFrame in Millisekunden auf.
 *
 * active ist 1 bei vorgemerktem Bild, sonst 0. afterPaint(signal) wartet zwei
 * Bildaufrufe und gibt dem Browser damit Gelegenheit zum Zeichnen. Das Promise
 * wird auch bei Abbruch, vor dem Start oder beim Abbau erfüllt. Anschließend den
 * Abbruchstatus prüfen. dispose() storniert das ausstehende Bild und löst alle
 * offenen Wartevorgänge auf.
 */
export function frames(target: { frame(now: number): void }) {
  const waiting = new Map<() => void, number>()
  let request: number | undefined
  function loop(now: number) {
    request = requestAnimationFrame(loop)
    for (const [done, remaining] of waiting) {
      if (remaining === 1) done()
      else waiting.set(done, remaining - 1)
    }
    target.frame(now)
  }
  return {
    id: 'frames',
    get active() {
      return Number(request !== undefined)
    },
    // Let a loading screen paint without creating a second chain of frame callbacks.
    afterPaint(signal: AbortSignal) {
      return new Promise<void>((resolve) => {
        if (signal.aborted || request === undefined) return resolve()
        const finish = () => {
          signal.removeEventListener('abort', finish)
          waiting.delete(finish)
          resolve()
        }
        waiting.set(finish, 2)
        signal.addEventListener('abort', finish, { once: true })
      })
    },
    start() {
      request = requestAnimationFrame(loop)
    },
    dispose() {
      if (request !== undefined) cancelAnimationFrame(request)
      request = undefined
      for (const finish of waiting.keys()) finish()
    },
  }
}
