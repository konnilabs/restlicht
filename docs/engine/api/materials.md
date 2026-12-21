---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/materials"
source: "engine/materials/index.ts"
exports: ["ContactPhysics","MaterialCatalog","MaterialProfile","StepProfile","Surface","SurfaceLayer","SurfaceLight","defineMaterials","surfaceQuery"]
---

# Oberflächen für Rendering, Audio und Physik

[Modulübersicht](README.md) · [Quellcode](../../../engine/materials/index.ts)

defineMaterials validiert die Katalogversion, IDs, Werte und Einheiten. Die erhaltenen Profile sind unveränderlich. surfaceQuery ermittelt eine Oberfläche an x und z in Metern. Die letzte passende Schicht hat Vorrang. Ein fehlendes Schrittprofil kennzeichnet eine Oberfläche ohne eigenen Schrittklang. Physikwerte haben in 0.2 keine Auswirkung auf Laufzeiten. Siehe [Materialsystem](../materials.md).

## Beispiel

```ts
import { defineMaterials, surfaceQuery } from '@engine/materials'
const surfaces = defineMaterials({ version: 1, profiles: {
  stone: { light: { albedo: .4, roughness: .7, metalness: 0, reflectance: .2 } }
} })
const sample = surfaceQuery(surfaces.stone)
console.log(sample(1, 2).light.roughness)
```

## Öffentliche Signaturen

### index.d.ts

```ts
/** Linear diffuse albedo, surface roughness, metallic fraction and highlight weight, each in [0, 1]. */
export interface SurfaceLight {
    readonly albedo: number;
    readonly roughness: number;
    readonly metalness: number;
    readonly reflectance: number;
}
/** Foot contact envelope. Zero ringHz and splash disable resonant and wet layers respectively. */
export interface StepProfile {
    readonly attackMs: number;
    readonly grain: number;
    readonly brush: number;
    readonly peak: number;
    readonly ringHz: number;
    readonly splash: number;
}
/** Optional contact coefficients. Reading these values never changes simulation behaviour. */
export interface ContactPhysics {
    readonly friction: number;
    readonly restitution: number;
}
/** A renderer-independent profile. Only walkable surfaces need a step profile. */
export interface MaterialProfile {
    readonly light: SurfaceLight;
    readonly step?: StepProfile;
    readonly physics?: ContactPhysics;
}
/** Validated profile with the original, stable game-defined identifier. */
export type Surface<Id extends string = string> = MaterialProfile & {
    readonly id: Id;
};
/** Frozen, directly addressable profiles. Each entry retains its own literal ID. */
export type MaterialCatalog<Id extends string> = {
    readonly [K in Id]: Surface<K>;
};
/**
 * Check a version 1 JSON or TypeScript catalog once at load time. Throws on an
 * unknown version, empty catalog, unknown field or invalid value. The returned
 * snapshot is independent of subsequent edits to the source object.
 */
export declare function defineMaterials<Id extends string>(source: {
    readonly version: number;
    readonly profiles: Readonly<Record<Id, MaterialProfile>>;
}): MaterialCatalog<Id>;
/** A local override in horizontal world coordinates. Last matching layer wins. */
export interface SurfaceLayer<Id extends string> {
    readonly surface: Surface<Id>;
    readonly contains: (x: number, z: number) => boolean;
}
/**
 * Resolve the material under a point with no per-query allocations or renderer
 * dependency. The caller supplies masks for its own geometry, e.g. a metal
 * grate above a water film. Layers are evaluated from the top down.
 */
export declare function surfaceQuery<Id extends string>(base: Surface<Id>, layers?: readonly SurfaceLayer<Id>[]): (x: number, z: number) => Surface<Id>;
```
