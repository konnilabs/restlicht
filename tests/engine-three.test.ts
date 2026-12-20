import { afterEach, expect, it, vi } from 'vitest'
import { collectResources, disposeTree, ThreeSurface } from '@engine/three'
import {
  BoxGeometry, InstancedMesh, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, ShaderMaterial, Texture,
} from 'three'

vi.mock('three', async (original) => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    constructor(public options: object) {}
    setSize = vi.fn()
    render = vi.fn()
    dispose = vi.fn()
  },
}))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps canvas, size policy and disposal local to each renderer', () => {
  const host = Object.assign(new EventTarget(), { innerWidth: 960, innerHeight: 540, devicePixelRatio: 2 })
  vi.stubGlobal('window', host)
  const canvas = {} as HTMLCanvasElement
  const a = new ThreeSurface(canvas, { antialias: true })
  const b = new ThreeSurface({} as HTMLCanvasElement)
  expect(a.renderer).toMatchObject({ options: { canvas, antialias: true } })
  const scale = vi.fn((_w, _h, dpr) => Math.min(1.6, dpr))
  const postSize = vi.fn()
  a.resize(scale, postSize)
  b.resize()
  expect(scale).toHaveBeenLastCalledWith(960, 540, 2)
  expect(postSize).toHaveBeenCalledWith(1536, 864)
  expect(a.renderer.setSize).toHaveBeenCalledWith(1536, 864, false)
  expect(b.renderer.setSize).toHaveBeenCalledWith(1920, 1080, false)
  const scene = new Scene(), camera = new PerspectiveCamera(), post = vi.fn()
  a.render(scene, camera)
  a.render(scene, camera, post)
  expect(post).toHaveBeenCalledTimes(1)
  expect(a.renderer.render).toHaveBeenCalledExactlyOnceWith(scene, camera)
  a.dispose()
  a.dispose()
  a.render(scene, camera)
  host.innerWidth = 500
  host.dispatchEvent(new Event('resize'))
  expect(a.renderer.render).toHaveBeenCalledTimes(1)
  expect(a.renderer.dispose).toHaveBeenCalledTimes(1)
  expect(scale).toHaveBeenCalledTimes(1)
  expect(b.renderer.setSize).toHaveBeenLastCalledWith(1000, 1080, false)
  b.dispose()
})

it('releases scene resources once, retaining borrowed source textures and geometry', () => {
  const source = new Scene()
  const geometry = new BoxGeometry(), map = new Texture()
  const base = new MeshBasicMaterial({ map })
  source.add(new Mesh(geometry, base))
  const shared = [geometry, base, map].map(r => vi.spyOn(r, 'dispose'))

  const scene = new Scene()
  const clone = base.clone()
  const instance = new InstancedMesh(geometry, clone, 3)
  const extra = new Texture()
  const shader = new ShaderMaterial({ uniforms: { map: { value: extra } } })
  scene.add(instance, new Mesh(geometry, [clone, shader]))
  const owned = [instance, clone, shader, extra].map(r => vi.spyOn(r, 'dispose'))
  disposeTree(scene, collectResources(source), [extra])
  expect(scene.children).toHaveLength(0)
  for (const spy of owned) expect(spy).toHaveBeenCalledTimes(1)
  for (const spy of shared) expect(spy).not.toHaveBeenCalled()
  disposeTree(source)
  for (const spy of shared) expect(spy).toHaveBeenCalledTimes(1)
})
