---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/browser"
source: "engine/browser/index.ts"
exports: ["frames"]
---

# Bildschleife im Browser

[Modulübersicht](README.md) · [Quellcode](../../../engine/browser/index.ts)

frames registriert genau eine Kette von requestAnimationFrame-Aufrufen als System. Die Runtime startet und stoppt sie. afterPaint lässt den Browser vor teurer Arbeit zeichnen. Bei Abbruch oder Abbau löst das Promise ebenfalls auf. Anschließend den Abbruchstatus prüfen. active ist 0 oder 1.

## Beispiel

```ts
import { Runtime } from '@engine/core'
import { frames } from '@engine/browser'
const game = new Runtime()
const host = frames(game)
game.add(host)
game.start()
const task = new AbortController()
await host.afterPaint(task.signal)
task.signal.throwIfAborted()
game.dispose()
```

## Öffentliche Signaturen

### index.d.ts

```ts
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
export declare function frames(target: {
    frame(now: number): void;
}): {
    id: string;
    readonly active: number;
    afterPaint(signal: AbortSignal): Promise<void>;
    start(): void;
    dispose(): void;
};
```
