import {
  InstancedMesh, Line, Mesh, Points, ShaderMaterial, Texture, WebGLRenderer,
  type Camera, type Object3D, type WebGLRendererParameters,
} from 'three'

/** Erhält Fenstermaße in CSS-Pixeln und die Geräte-Pixeldichte. Liefert den gewünschten positiven Skalierungsfaktor. */
export type Resolution = (width: number, height: number, dpr: number) => number

/** WebGL-Ausgabe einer Anwendung. Bildschleife, Kamera und Szenenverwaltung gehören dem Aufrufer. */
export class ThreeSurface {
  readonly renderer: WebGLRenderer
  private resolution: Resolution = (_w, _h, dpr) => dpr
  private afterResize?: (width: number, height: number) => void
  private readonly onResize = () => this.resize()
  private disposed = false

  /**
   * Erstellt den Renderer auf der übergebenen Canvas und registriert einen
   * Resize-Listener am Fenster. Fehler beim Erzeugen des WebGL-Kontexts
   * werden weitergereicht. Für die initiale Größe einmal resize() aufrufen.
   */
  constructor(canvas: HTMLCanvasElement, options: Omit<WebGLRendererParameters, 'canvas'> = {}) {
    this.renderer = new WebGLRenderer({ ...options, canvas })
    window.addEventListener('resize', this.onResize)
  }

  /**
   * Passt den Zeichenpuffer an das Fenster an und behält beide Rückrufe
   * für spätere Größenänderungen bei. Die CSS-Größe bleibt unverändert.
   * @param resolution Berechnet die Skalierung, standardmäßig die Geräte-Pixeldichte.
   * @param afterResize Erhält die gerundeten Pixelmaße des Puffers, etwa für Renderpässe.
   */
  resize(resolution = this.resolution, afterResize = this.afterResize) {
    if (this.disposed) return
    this.resolution = resolution
    this.afterResize = afterResize
    const width = Math.max(1, window.innerWidth)
    const height = Math.max(1, window.innerHeight)
    const scale = resolution(width, height, window.devicePixelRatio)
    const w = Math.max(1, Math.round(width * scale))
    const h = Math.max(1, Math.round(height * scale))
    this.renderer.setSize(w, h, false)
    afterResize?.(w, h)
  }

  /**
   * Zeichnet die Szene mit der Kamera. Bei gesetztem postprocess übernimmt
   * dieser Rückruf die gesamte Ausgabe einschließlich des Szenenpasses.
   */
  render(scene: Object3D, camera: Camera, postprocess?: () => void) {
    if (this.disposed) return
    if (postprocess) postprocess()
    else this.renderer.render(scene, camera)
  }

  /**
   * Entfernt den Listener und gibt den Renderer einmal frei. resize() und render()
   * bleiben anschließend wirkungslos. Szenen und eigene Renderpässe separat freigeben.
   */
  dispose() {
    if (this.disposed) return
    this.disposed = true
    window.removeEventListener('resize', this.onResize)
    this.afterResize = undefined
    this.renderer.dispose()
  }
}

/** Freigabevertrag für eine Ressource, etwa eine Geometrie, Textur oder ein Material. */
export type Resource = { dispose(): void }

/**
 * Sammelt Geometrien, Materialien, direkt referenzierte Texturen und Instanzpuffer
 * von Meshes, Linien und Punkten. Erfasst auch einzelne Texturen in Shader-Uniforms.
 * @returns Die ergänzte Zielmenge oder eine neue Menge. Zum Schutz geliehener
 * Ressourcen das Ergebnis für das Quellmodell an disposeTree() übergeben.
 */
export function collectResources(root: Object3D, target = new Set<Resource>()) {
  root.traverse((node) => {
    if (!(node instanceof Mesh || node instanceof Line || node instanceof Points)) return
    if (node instanceof InstancedMesh) target.add(node)
    target.add(node.geometry)
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      if (target.has(mat)) continue
      target.add(mat)
      for (const value of Object.values(mat)) if (value instanceof Texture) target.add(value)
      if (mat instanceof ShaderMaterial) {
        for (const { value } of Object.values(mat.uniforms)) if (value instanceof Texture) target.add(value)
      }
    }
  })
  return target
}

/**
 * Entfernt alle Kinder von root und gibt jede erfasste eigene Ressource
 * pro Aufruf einmal frei. Eine Freigabe mit Fehler unterbricht den Durchlauf.
 * @param borrowed Geteilte Ressourcen, deren Eigentümer sie später selbst freigibt.
 * @param pending Bereits angelegte Ressourcen, die noch nicht am Szenenbaum hängen.
 */
export function disposeTree(root: Object3D, borrowed?: ReadonlySet<Resource>, pending?: Iterable<Resource>) {
  const owned = collectResources(root)
  if (pending) for (const resource of pending) owned.add(resource)
  root.clear()
  for (const resource of owned) if (!borrowed?.has(resource)) resource.dispose()
}
