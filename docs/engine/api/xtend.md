---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/xtend"
source: "engine/xtend/index.ts"
exports: ["Descriptor","mount","readyXTend"]
---

# XTend und Benutzeroberflächen

[Modulübersicht](README.md) · [Quellcode](../../../engine/xtend/index.ts)

Nach readyXTend den UI-Baum mit mount verbinden. get gibt die letzte eingereichte Projektion zurück. set führt Teiländerungen zusammen, text aktualisiert ein optionales Textziel. listen delegiert Klicks anhand von data-act und liefert die Abmeldung. stats zählt Publikationen und Abonnements. dispose löst die Bindung und leert das DOM-Ziel. Das Spiel übergibt einfache Zustandsdaten.

## Beispiel

```ts
import { readyXTend, mount } from '@engine/xtend'
await readyXTend()
const ui = mount(document.createElement('div'), { score: 0 },
  state => ({ type: 'text', text: String(state.score) }), { name: 'points' })
ui.set({ score: 1 })
ui.dispose()
```

## Öffentliche Signaturen

### index.d.ts

```ts
import { type XTendDescriptor } from '@ccslabs/xtend';
/** Initialisiert den XTend-Host. Vor dem ersten mount() auf die erfolgreiche Auflösung warten. */
export { readyXTend } from '@ccslabs/xtend';
/** Deklarativer XTend-Baum, den die Ansicht aus ihrem Anzeigestand ableitet. */
export type Descriptor = XTendDescriptor;
type Options<S> = {
    /** Kennung für die geplanten XTend-Aufträge dieser Ansicht. */
    name: string;
    /** Läuft nach einem vollständigen Aufbau mit dessen Anzeigestand. */
    afterPaint?: (state: S) => void;
    /** Optionaler CSS-Selektor innerhalb von root für einzelne Textänderungen. */
    textTarget?: string;
};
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
export declare function mount<S extends object>(root: HTMLElement, initial: S, descriptor: (state: S) => Descriptor, options: Options<S>): {
    get: () => S;
    set(patch: Partial<S>, draw?: boolean): void;
    text(label: string): void;
    listen(dispatch: (action: string) => void): () => void;
    stats: () => {
        subscriptions: number;
        publications: number;
    };
    dispose(): void;
};
```
