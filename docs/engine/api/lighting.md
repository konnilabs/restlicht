---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/lighting"
source: "engine/lighting/index.ts"
exports: ["Irradiance","LightBarrier","ProbeField","ProbeLayout","Quality","effectiveQuality","encodeProbes","lightVisible","profiles","qualities","renderScale"]
---

# Lichtproben und Qualitätsprofile

[Modulübersicht](README.md) · [Quellcode](../../../engine/lighting/index.ts)

Koordinaten in Metern, Licht in linearem RGB. Beim Build erzeugt encodeProbes einen Block für genau ein Raster und eine Inhaltsrevision. ProbeField weist falsche Revisionen oder beschädigte Bytes zurück. sample schreibt in ein vorhandenes Ziel. Bei fehlender Abdeckung liefert es false. lightVisible prüft Wände und Stürze. effectiveQuality bestimmt die wirksame Stufe, renderScale den Skalierungsfaktor. Details in [Lichtberechnung](../lighting.md).

## Beispiel

```ts
import { ProbeField, encodeProbes, effectiveQuality } from '@engine/lighting'
const grid = { width: 2, height: 2, depth: 2, nx: 1, ny: 1, nz: 1, barriers: [] }
const bytes = encodeProbes(grid, 'r1', new Float32Array([.2,.3,.4]))
const field = new ProbeField(grid, 'r1', bytes)
const rgb = { r: 0, g: 0, b: 0 }
field.sample(1,1,1,rgb)
console.log(rgb, effectiveQuality('Ultra', true, 4096))
```

## Öffentliche Signaturen

### profiles.d.ts

```ts
/** Display presets. Their choice never changes the simulation or audio. */
export declare const qualities: readonly [
    "Sparsam",
    "Hoch",
    "Ultra"
];
export type Quality = (typeof qualities)[number];
/** Per-view limits in physical pixels. A zero shadow size disables the depth pass. */
export declare const profiles: {
    readonly Sparsam: {
        readonly scale: 0.73;
        readonly pixels: 2350000;
        readonly maxDpr: 1.6;
        readonly shadowSize: 0;
        readonly reflectionSize: 320;
        readonly samples: 0;
        readonly bloom: 0;
    };
    readonly Hoch: {
        readonly scale: 1;
        readonly pixels: 2350000;
        readonly maxDpr: 1.6;
        readonly shadowSize: 1024;
        readonly reflectionSize: 768;
        readonly samples: 2;
        readonly bloom: 0.27;
    };
    readonly Ultra: {
        readonly scale: 1;
        readonly pixels: 4147200;
        readonly maxDpr: 2;
        readonly shadowSize: 2048;
        readonly reflectionSize: 1280;
        readonly samples: 4;
        readonly bloom: 0.32;
    };
};
/** Keep the persisted preference intact when a particular GPU lacks float targets. */
export declare function effectiveQuality(preference: Quality, hdr: boolean, maxTextureSize: number): Quality;
/** Limit render resolution independently of CSS dimensions. */
export declare function renderScale(quality: Quality, w: number, h: number, dpr: number): number;
```

### index.d.ts

```ts
/** Solid XZ rectangle in world units extending from bottom to the ceiling. */
export type LightBarrier = {
    x: number;
    z: number;
    w: number;
    d: number;
    bottom: number;
};
/** Regular cell-centred irradiance grid, with its lower corner at world (0,0,0). */
export type ProbeLayout = {
    width: number;
    height: number;
    depth: number;
    nx: number;
    ny: number;
    nz: number;
    barriers: readonly LightBarrier[];
};
/** Mutable linear RGB result. Compatible with a renderer's colour object. */
export type Irradiance = {
    r: number;
    g: number;
    b: number;
};
/** Test a segment against walls and overhead barriers. Both endpoints are in world coordinates. */
export declare function lightVisible(barriers: readonly LightBarrier[], x: number, y: number, z: number, tx: number, ty: number, tz: number): boolean;
/** Encode a complete grid of linear RGB triplets, X fastest, then Z, then Y. Values above 2 saturate. */
export declare function encodeProbes(grid: ProbeLayout, revision: string, values: Float32Array): Uint8Array;
/** Read-only, renderer-independent field of indirect illumination. Hold the layout immutable during use. */
export declare class ProbeField {
    /** Rejects incompatible bake inputs, invalid dimensions, format or checksum before use. */
    constructor(grid: ProbeLayout, revision: string, bytes: Uint8Array);
    /** Interpolate up to eight visible probes. Overwrites out, returning false and black outside coverage. */
    sample(x: number, y: number, z: number, out: Irradiance): boolean;
}
```
