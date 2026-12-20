import {
  InstancedMesh, Line, Mesh, Points, ShaderMaterial, Texture, WebGLRenderer,
  type Camera, type Object3D, type WebGLRendererParameters,
} from 'three'

/** CSS viewport -> desired drawing-buffer scale. Keep camera rules with the game. */
export type Resolution = (width: number, height: number, dpr: number) => number

/** One application owns one WebGL surface. It has no frame loop or simulation state. */
export class ThreeSurface {
  readonly renderer: WebGLRenderer
  private resolution: Resolution = (_w, _h, dpr) => dpr
  private afterResize?: (width: number, height: number) => void
  private readonly onResize = () => this.resize()
  private disposed = false

  constructor(canvas: HTMLCanvasElement, options: Omit<WebGLRendererParameters, 'canvas'> = {}) {
    this.renderer = new WebGLRenderer({ ...options, canvas })
    window.addEventListener('resize', this.onResize)
  }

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

  render(scene: Object3D, camera: Camera, postprocess?: () => void) {
    if (this.disposed) return
    if (postprocess) postprocess()
    else this.renderer.render(scene, camera)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    window.removeEventListener('resize', this.onResize)
    this.afterResize = undefined
    this.renderer.dispose()
  }
}

export type Resource = { dispose(): void }

/** Also used to mark borrowed objects (e.g. geometry and maps of a leased glTF). */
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

/** Dispose only scene-owned objects, including resources created before a failed mount. */
export function disposeTree(root: Object3D, borrowed?: ReadonlySet<Resource>, pending?: Iterable<Resource>) {
  const owned = collectResources(root)
  if (pending) for (const resource of pending) owned.add(resource)
  root.clear()
  for (const resource of owned) if (!borrowed?.has(resource)) resource.dispose()
}
