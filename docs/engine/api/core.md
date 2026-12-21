---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/core"
source: "engine/core/index.ts"
exports: ["Axes","Frame","Inputs","Runtime","System","Tick"]
---

# Simulation und Lebenszyklus

[Modulübersicht](README.md) · [Quellcode](../../../engine/core/index.ts)

Runtime besitzt die Systemreihenfolge und die feste Simulationsuhr. frame erwartet monotone Millisekunden. Der Tick erhält Sekunden. Standard sind 60 Hz und höchstens fünf Nachholschritte. Systeme vor start in Abhängigkeitsreihenfolge registrieren. control reagiert auch in Pause, action und delta gelten für einen Tick, hold bleibt bis zur Änderung aktiv. consume leert einmalige Eingaben. reset verwirft den Zeitrest und Eingaben. Nach dispose keine neue Sitzung auf derselben Instanz starten.

## Beispiel

```ts
import { Runtime } from '@engine/core'
const runtime = new Runtime({ hz: 60 })
runtime.add({ id: 'clock', tick: ({ dt }) => console.log(dt) })
runtime.start()
runtime.frame(0)
runtime.frame(17)
runtime.dispose()
```

## Öffentliche Signaturen

### index.d.ts

```ts
/** Werte je Eingabeachse. Unbelegte Schlüssel liefern undefined. */
export type Axes<K extends string> = Readonly<Partial<Record<K, number>>>;
/** Einmalige Aktionen in Reihenfolge, gehaltene Werte und aufsummierte Änderungen für einen Tick. */
export interface Inputs<A, H extends string, D extends string> {
    readonly actions: readonly A[];
    readonly held: Axes<H>;
    readonly deltas: Axes<D>;
}
export interface Tick<A, H extends string, D extends string> extends Inputs<A, H, D> {
    /** Fortlaufende Nummer ab null, auch über reset() hinweg. */
    readonly tick: number;
    /** Feste Dauer eines Simulationsschritts in Sekunden. */
    readonly dt: number;
}
export interface Frame {
    /** Zeitstempel des Hosts in Millisekunden. Rücksprünge werden bis zum nächsten reset() abgefangen. */
    readonly now: number;
    /** Anteil eines weiteren Ticks, den die Darstellung zur Interpolation nutzen kann. */
    readonly alpha: number;
    /** Tatsächlich ausgeführte Simulationsschritte in diesem Bild. */
    readonly steps: number;
    /** Wegen der Nachholgrenze verworfene Simulationszeit dieses Bildes in Millisekunden. */
    readonly droppedMs: number;
}
/**
 * Systeme laufen synchron in Registrierungsreihenfolge. Jede ID aus dependsOn
 * muss vorher registriert sein. sample läuft einmal pro Bild, beforeTick vor
 * der Eingabeübernahme und tick danach. dispose gibt eigene Ressourcen frei.
 */
export interface System<A = never, H extends string = never, D extends string = never, C = never> {
    readonly id: string;
    readonly dependsOn?: readonly string[];
    start?(): void;
    control?(control: C): void;
    sample?(now: number): void;
    beforeTick?(tick: number): void;
    tick?(step: Tick<A, H, D>): void;
    render?(frame: Frame): void;
    dispose?(): void;
}
/**
 * Feste Simulationsuhr für eine Spielsitzung. A beschreibt Aktionen, H gehaltene
 * Achsen, D relative Änderungen und C die auch in Pause erlaubten Steuerbefehle.
 * Der Host liefert die Zeit über frame(). Für eine neue Sitzung nach dispose()
 * eine neue Instanz erstellen.
 */
export declare class Runtime<A = never, H extends string = never, D extends string = never, C = never> {
    /**
     * hz legt die Schritte je Sekunde fest (Standard 60), maxSteps begrenzt
     * die Nachholschritte pro Bild (Standard 5).
     * @throws RangeError bei nicht positiver oder nicht endlicher Frequenz
     * oder wenn maxSteps keine sichere positive Ganzzahl ist.
     */
    constructor({ hz, maxSteps }?: {
        hz?: number;
        maxSteps?: number;
    });
    /**
     * Verarbeitet ein Bild und liefert dieselben Messwerte, die render erhält.
     * Der erste Aufruf nach dem Start oder reset() setzt den Zeitbezug. Auch in
     * Pause und ohne Tick werden Eingabequellen abgefragt und Bilder gezeichnet.
     * @param time Monotoner Zeitstempel in Millisekunden.
     * @throws Bei inaktiver Laufzeit oder nicht endlichem Zeitstempel.
     */
    frame(time: number): Frame;
    /** Wahr zwischen erfolgreichem Start und Abbau, auch während einer Pause. */
    get running(): boolean;
    get paused(): boolean;
    /** Registriert vor dem Start ein System und gibt diese Laufzeit zum Verketten zurück. */
    add(system: System<A, H, D, C>): this;
    /**
     * Prüft IDs und Abhängigkeiten und startet die Systeme einmal synchron.
     * Scheitert ein Start-Hook, werden auch seine teilweise angelegten Ressourcen
     * über dispose() freigegeben. Bei zusätzlichem Abbaufehler folgt ein AggregateError.
     */
    start(): void;
    /**
     * Verteilt Steuerbefehle synchron, auch in Pause. Verschachtelte Befehle
     * folgen erst nach dem aktuellen Durchlauf. Vor Start und nach Abbau wirkungslos.
     */
    control(command: C): void;
    /** Puffert eine einmalige Aktion für den nächsten aktiven Tick. Eingaben in Pause verfallen. */
    action(command: A): void;
    /** Ersetzt den gehaltenen Wert bis zum nächsten hold() oder reset(). Zum Loslassen 0 übergeben. */
    hold(key: H, value: number): void;
    /** Addiert eine relative Änderung für den nächsten aktiven Tick. */
    delta(key: D, amount: number): void;
    /**
     * Liefert den aktuellen Eingabestand und leert Aktionen und relative Änderungen.
     * frame() ruft dies bereits pro Tick auf. Ein manueller Aufruf entnimmt die Eingaben vorzeitig.
     */
    consume(): Inputs<A, H, D>;
    /** Löscht Zeitrest, Zeitbezug und Spieleingaben. Ticknummer und Pausenstatus bleiben erhalten. */
    reset(): void;
    /** Stoppt die Simulation und verwirft offene Spieleingaben samt Zeitrest. */
    pause(): void;
    /** Beendet die Pause. Das erste folgende Bild setzt den neuen Zeitbezug. */
    resume(): void;
    /**
     * Beendet die Sitzung und gibt gestartete Systeme in umgekehrter Reihenfolge
     * frei. Wiederholte Aufrufe bleiben wirkungslos.
     * @throws AggregateError nach allen Freigabeversuchen, falls ein System fehlschlug.
     */
    dispose(): void;
}
```
