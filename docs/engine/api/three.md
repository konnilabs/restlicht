---
schema: restlicht.module.v1
version: "0.2.0"
module: "@engine/three"
source: "engine/three/index.ts"
exports: ["Resolution","Resource","ThreeSurface","collectResources","disposeTree"]
---

# WebGL-Fläche und GPU-Ressourcen

[Modulübersicht](README.md) · [Quellcode](../../../engine/three/index.ts)

ThreeSurface verwaltet eine Canvas und den Resize-Listener. resize erhält eine Funktion für die Pixeldichte und optional eine Funktion für die tatsächliche Puffergröße. render erlaubt einen eigenen Postprocessing-Pass. collectResources erfasst geliehene Ressourcen, die disposeTree beim Abbau ausspart. Bei gemeinsamen GLBs gibt der AssetPool diese nach der letzten Nutzung frei. Die App besitzt die Bildschleife.

## Beispiel

```ts
import { ThreeSurface, disposeTree } from '@engine/three'
import { PerspectiveCamera, Scene } from 'three'
const surface = new ThreeSurface(document.createElement('canvas'))
const scene = new Scene()
surface.resize((_w, _h, dpr) => Math.min(dpr, 2))
surface.render(scene, new PerspectiveCamera())
disposeTree(scene)
surface.dispose()
```

## Öffentliche Signaturen

### index.d.ts

```ts
import { WebGLRenderer, type Camera, type Object3D, type WebGLRendererParameters } from 'three';
/** Erhält Fenstermaße in CSS-Pixeln und die Geräte-Pixeldichte. Liefert den gewünschten positiven Skalierungsfaktor. */
export type Resolution = (width: number, height: number, dpr: number) => number;
/** WebGL-Ausgabe einer Anwendung. Bildschleife, Kamera und Szenenverwaltung gehören dem Aufrufer. */
export declare class ThreeSurface {
    readonly renderer: WebGLRenderer;
    /**
     * Erstellt den Renderer auf der übergebenen Canvas und registriert einen
     * Resize-Listener am Fenster. Fehler beim Erzeugen des WebGL-Kontexts
     * werden weitergereicht. Für die initiale Größe einmal resize() aufrufen.
     */
    constructor(canvas: HTMLCanvasElement, options?: Omit<WebGLRendererParameters, 'canvas'>);
    /**
     * Passt den Zeichenpuffer an das Fenster an und behält beide Rückrufe
     * für spätere Größenänderungen bei. Die CSS-Größe bleibt unverändert.
     * @param resolution Berechnet die Skalierung, standardmäßig die Geräte-Pixeldichte.
     * @param afterResize Erhält die gerundeten Pixelmaße des Puffers, etwa für Renderpässe.
     */
    resize(resolution?: Resolution, afterResize?: ((width: number, height: number) => void) | undefined): void;
    /**
     * Zeichnet die Szene mit der Kamera. Bei gesetztem postprocess übernimmt
     * dieser Rückruf die gesamte Ausgabe einschließlich des Szenenpasses.
     */
    render(scene: Object3D, camera: Camera, postprocess?: () => void): void;
    /**
     * Entfernt den Listener und gibt den Renderer einmal frei. resize() und render()
     * bleiben anschließend wirkungslos. Szenen und eigene Renderpässe separat freigeben.
     */
    dispose(): void;
}
/** Freigabevertrag für eine Ressource, etwa eine Geometrie, Textur oder ein Material. */
export type Resource = {
    dispose(): void;
};
/**
 * Sammelt Geometrien, Materialien, direkt referenzierte Texturen und Instanzpuffer
 * von Meshes, Linien und Punkten. Erfasst auch einzelne Texturen in Shader-Uniforms.
 * @returns Die ergänzte Zielmenge oder eine neue Menge. Zum Schutz geliehener
 * Ressourcen das Ergebnis für das Quellmodell an disposeTree() übergeben.
 */
export declare function collectResources(root: Object3D, target?: Set<Resource>): Set<Resource>;
/**
 * Entfernt alle Kinder von root und gibt jede erfasste eigene Ressource
 * pro Aufruf einmal frei. Eine Freigabe mit Fehler unterbricht den Durchlauf.
 * @param borrowed Geteilte Ressourcen, deren Eigentümer sie später selbst freigibt.
 * @param pending Bereits angelegte Ressourcen, die noch nicht am Szenenbaum hängen.
 */
export declare function disposeTree(root: Object3D, borrowed?: ReadonlySet<Resource>, pending?: Iterable<Resource>): void;
```
