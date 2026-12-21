---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/geometry"
source: "engine/geometry/index.ts"
exports: ["Point","Rect","diskClear","entry","sweepClear"]
---

# Geometrie und Kollision

[Modulübersicht](README.md) · [Quellcode](../../../engine/geometry/index.ts)

Die Bodenebene verwendet x und z in derselben Einheit wie Radius, Breite w und Tiefe d. Rechtecke sind um ihren Mittelpunkt definiert. diskClear prüft einen Standpunkt. entry liefert den ersten Treffer auf dem Segment als Anteil von 0 bis 1 oder Infinity. sweepClear prüft das gesamte Segment mit runden Ecken, auch bei schnellen Bewegungen.

## Beispiel

```ts
import { diskClear, sweepClear } from '@engine/geometry'
const walls = [{ x: 2, z: 0, w: 0.1, d: 2 }]
const start = { x: 0, z: 0 }
console.log(diskClear(walls, 0, 0, .3))
console.log(sweepClear(start, { x: 4, z: 0 }, walls, .3))
```

## Öffentliche Signaturen

### index.d.ts

```ts
/** Punkt in der XZ-Ebene. Alle Abstände, Ausdehnungen und Radien verwenden dieselbe Einheit. */
export type Point = {
    x: number;
    z: number;
};
/** Achsenparalleles Rechteck mit Mittelpunkt (x, z), voller Breite w entlang X und voller Tiefe d entlang Z. */
export type Rect = Point & {
    w: number;
    d: number;
};
/**
 * Prüft eine Kreisscheibe mit Mittelpunkt (x, z) und positivem Radius.
 * Liefert true, wenn sie in kein Hindernis eindringt. Reine Berührung ist erlaubt.
 */
export declare function diskClear(solids: readonly Rect[], x: number, z: number, radius: number): boolean;
/**
 * Ermittelt den ersten Kontakt der Strecke von a nach b mit dem Rechteck r.
 * expandX und expandZ erweitern die Halbausdehnungen in Weltkoordinaten.
 * @returns Streckenanteil zwischen 0 und 1, bei Start im Rechteck 0,
 * ohne Berührung Infinity.
 */
export declare function entry(a: Point, b: Point, r: Rect, expandX?: number, expandZ?: number): number;
/**
 * Liefert true, wenn eine Scheibe mit positivem Radius den gesamten Weg von
 * a nach b ohne Eindringen zurücklegen kann. Prüft auch abgerundete Ecken und
 * schmale Hindernisse zwischen den Endpunkten. Verändert die Positionen nicht.
 */
export declare function sweepClear(a: Point, b: Point, solids: readonly Rect[], radius: number): boolean;
```
