import { readFileSync } from 'node:fs'
import { Mesh, Texture, MeshStandardMaterial, Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'

// Stop a real Blender decode immediately before it reaches the scene.
const fixture = () => Uint8Array.from(readFileSync('public/assets/models/chair.glb')).buffer
const chair = () => new GLTFLoader().parseAsync(fixture(), '')
const make = () => {
  const kit = new Kit(levels[0], [])
  kit.model('chair', 1, 0, 1)
  return kit
}

beforeEach(() => {
  vi.stubGlobal('fetch', async () => new Response(fixture()))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('does not repopulate a disposed scene when an uncancellable decoder finishes', async () => {
  const model = await chair()
  const mesh = model.scene.getObjectByProperty('isMesh', true) as Mesh
  const freed = vi.spyOn(mesh.geometry, 'dispose')
  const deferred = Promise.withResolvers<typeof model>()
  const started = Promise.withResolvers<void>()
  vi.spyOn(GLTFLoader.prototype, 'parseAsync').mockImplementation(() => {
    started.resolve()
    return deferred.promise
  })
  const kit = make()
  const done = kit.finish().catch(() => undefined)
  await started.promise
  kit.dispose()
  deferred.resolve(model)
  await done
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(kit.scene.children).toHaveLength(0)
  expect(freed).toHaveBeenCalledTimes(1)
})

it('frees decoded source geometry when a second mandatory asset fails', async () => {
  const model = await chair()
  const mesh = model.scene.getObjectByProperty('isMesh', true) as Mesh
  const freed = vi.spyOn(mesh.geometry, 'dispose')
  vi.spyOn(GLTFLoader.prototype, 'parseAsync').mockResolvedValueOnce(model).mockRejectedValueOnce(Error('broken'))
  const kit = make()
  kit.model('desk', 2, 0, 2)
  await expect(kit.finish()).rejects.toThrow(/desk\.glb/)
  kit.dispose()
  expect(freed).toHaveBeenCalledTimes(1)
})

it('rejects a syntactically valid but empty mandatory model by name', async () => {
  const model = await chair()
  vi.spyOn(GLTFLoader.prototype, 'parseAsync').mockResolvedValue({ ...model, scene: new Group() })
  const kit = make()
  try {
    await expect(kit.finish()).rejects.toThrow(/chair\.glb/)
  } finally { kit.dispose() }
})

it('disposes repeated materials and textures once even across duplicate calls', () => {
  const kit = new Kit(levels[0], [])
  const map = new Texture()
  const mat = new MeshStandardMaterial({ map })
  const mesh = new Mesh(undefined, mat)
  const spies = [mesh.geometry, mat, map].map(resource => vi.spyOn(resource, 'dispose'))
  kit.scene.add(mesh, mesh.clone())
  kit.dispose()
  kit.dispose()
  for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
})
