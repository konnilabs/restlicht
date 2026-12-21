---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/illumination"
source: "engine/illumination/index.ts"
exports: ["Emitter","LocalIllumination","Scattering"]
---

# Lokale Beleuchtung im Three.js-Renderer

[Modulübersicht](README.md) · [Quellcode](../../../engine/illumination/index.ts)

Eine Instanz pro Szene. bind erweitert vor dem ersten Rendern MeshBasicMaterial oder mit pbr=true MeshStandardMaterial. cast markiert deckende Geometrie auf Ebene 29. update nach dem Sichtbarkeitstest und vor Spiegelungen aufrufen. Bei geänderten Objekten die Revision erhöhen, bei bewegtem Licht die aktualisierte Kamera übergeben. Größe 0 deaktiviert den Pass. generation erlaubt es, Spiegelungen nach Lichtwechseln gezielt neu zu zeichnen. Beim Szenenwechsel dispose aufrufen.

## Beispiel

```ts
import { LocalIllumination } from '@engine/illumination'
import { Mesh, MeshStandardMaterial, BoxGeometry } from 'three'
const effect = new LocalIllumination()
const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
effect.bind(mesh.material, { roughness: .5, metalness: 0, reflectance: .3 }, true)
effect.cast(mesh)
effect.dispose()
mesh.geometry.dispose()
mesh.material.dispose()
```

## Öffentliche Signaturen

### index.d.ts

```ts
import { Color, PerspectiveCamera, type Material, type Mesh, type Scene, type WebGLRenderer } from 'three';
/** One emitter in world metres. Intensity is relative to the baked direct component. */
export interface Emitter {
    x: number;
    y: number;
    z: number;
    range: number;
    color: Color;
    /** Half width of a linear diffuser, metres along the world X axis. */
    stripHalf?: number;
}
/** Relative surface parameters in [0,1] shared with the material catalogue. */
export interface Scattering {
    roughness: number;
    metalness: number;
    reflectance: number;
}
/** One local shadow map shared by static emitters and an optional moving inspection light.
 * Bind before first render. Give each scene its own instance, and dispose on scene exit.
 * Static depths are reused until caster visibility, emitter or resolution changes.
 */
export declare class LocalIllumination {
    /** Incremented after lighting changes. Can invalidate a cached planar reflection. */
    get generation(): number;
    /** Add a receiver while preserving existing Three shader customisations. */
    bind(material: Material, finish: Scattering, pbr?: boolean): void;
    /** Opaque casters use a reserved layer so decals, dust and sky are excluded. */
    cast(mesh: Mesh): void;
    /** Update before rendering mirrors or the main camera. A missing emitter disables the effect.
     * Passing an eye camera instead selects a handheld beam. All distances are world metres.
     */
    update(renderer: WebGLRenderer, scene: Scene, size: number, emitter: Emitter | undefined, eye?: PerspectiveCamera, revision?: number, intensity?: number): void;
    /** Release the cached depth texture, render target and depth shader. */
    dispose(): void;
}
```
