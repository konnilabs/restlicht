import { readFileSync } from 'node:fs'
import { AssetPool } from '@engine/assets'
import { InstancedMesh, type Group, type Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, expect, it, vi } from 'vitest'
import { models } from '../public/assets/models/manifest.json'
import { Kit } from '../src/kit'
import { levels } from '../src/levels'
import { createModels } from '../src/modelAssets'
import type { ModelId } from '../src/campaign'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const bytes = (id: ModelId) => Uint8Array.from(readFileSync('public/' + models[id].file)).buffer
const glb = (id: ModelId) => new GLTFLoader().parseAsync(bytes(id), '')
const fixture = (id: ModelId) => {
  const kit = new Kit(levels[0], [])
  kit.model(id, 1, 0, 1)
  return kit
}
const firstMesh = (root: Group) => root.getObjectByProperty('isMesh', true) as Mesh
const mockModels = () => {
  const request = vi.fn(async (url: string) => new Response(Uint8Array.from(readFileSync('public' + url))))
  vi.stubGlobal('fetch', request)
  return request
}

it('decodes every required file by manifest ID with the actual materials', async () => {
  const requests = mockModels()
  const pool = createModels()
  const ids = Object.keys(models) as ModelId[]
  for (const id of ids) {
    const lease = pool.acquire(id)
    expect(firstMesh(await lease.ready)).toBeDefined()
    lease.dispose()
    expect(pool.stats()).toEqual({ entries: 0, references: 0, loading: 0 })
  }
  expect(requests.mock.calls.map(([url]) => url)).toEqual(ids.map(id => '/' + models[id].file))
})

it('isolates A → B → A while A completes last and B fails late', async () => {
  const one = await glb('chair'), two = await glb('chair')
  const obsolete = vi.spyOn(firstMesh(one.scene).geometry, 'dispose')
  const current = vi.spyOn(firstMesh(two.scene).geometry, 'dispose')
  const loads = [0, 1, 2].map(() => ({
    started: Promise.withResolvers<void>(),
    data: Promise.withResolvers<typeof one>(),
    controller: new AbortController(),
  }))
  mockModels()
  const decoder = vi.spyOn(GLTFLoader.prototype, 'parseAsync')
  for (const load of loads) decoder.mockImplementationOnce(() => {
    load.started.resolve()
    return load.data.promise
  })
  const pool = createModels()
  const old = fixture('chair'), other = fixture('desk'), next = fixture('chair')
  const a = expect(old.finish(pool, loads[0].controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  await loads[0].started.promise
  loads[0].controller.abort()
  const b = expect(other.finish(pool, loads[1].controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  await loads[1].started.promise
  loads[1].controller.abort()
  const c = next.finish(pool, loads[2].controller.signal)
  await loads[2].started.promise
  loads[2].data.resolve(two)
  await c
  loads[1].data.reject(Error('broken'))
  await b
  loads[0].data.resolve(one)
  await a
  expect(obsolete).toHaveBeenCalledTimes(1)
  expect(current).not.toHaveBeenCalled()
  expect(old.scene.children).toHaveLength(0)
  expect(other.scene.children).toHaveLength(0)
  const mesh = next.scene.getObjectByName('blender/chair:') as InstancedMesh
  expect(mesh.geometry).toBe(firstMesh(two.scene).geometry)
  expect(pool.stats()).toEqual({ entries: 1, references: 1, loading: 0 })
  next.dispose()
  next.dispose()
  expect(current).toHaveBeenCalledTimes(1)
  expect(pool.stats().entries).toBe(0)
})

it('shares a real GLB until both scenes release their leases, including during loading', async () => {
  const requests = mockModels()
  const pool = createModels()
  const a = fixture('chair'), b = fixture('chair')
  const ready = Promise.all([a.finish(pool), b.finish(pool)])
  expect(pool.stats()).toEqual({ entries: 1, references: 2, loading: 1 })
  await ready
  expect(requests).toHaveBeenCalledTimes(1)
  const first = a.scene.getObjectByName('blender/chair:') as InstancedMesh
  const second = b.scene.getObjectByName('blender/chair:') as InstancedMesh
  expect(first.material).not.toBe(second.material)
  expect(first.geometry).toBe(second.geometry)
  const freed = vi.spyOn(first.geometry, 'dispose')
  a.dispose()
  pool.dispose()
  pool.dispose()
  expect(freed).not.toHaveBeenCalled()
  expect(pool.stats()).toEqual({ entries: 1, references: 1, loading: 0 })
  b.dispose()
  expect(freed).toHaveBeenCalledTimes(1)
  expect(pool.stats().entries).toBe(0)
})

it('keeps lightSlope attributes private when scenes share a traverse model', async () => {
  mockModels()
  const pool = createModels()
  const a = fixture('traverse'), b = fixture('traverse')
  b.model('traverse', 2, 0, 2)
  await Promise.all([a.finish(pool), b.finish(pool)])
  const slope = (kit: Kit) => kit.scene.children.find((o): o is InstancedMesh =>
    o instanceof InstancedMesh && o.geometry.hasAttribute('lightSlope')
  )!.geometry.getAttribute('lightSlope')
  expect(slope(a).count).toBe(1)
  expect(slope(b).count).toBe(2)
  expect(slope(a)).not.toBe(slope(b))
  a.dispose()
  b.dispose()
})

it('diagnoses a valid GLB in the wrong slot, then retries with a fresh lease', async () => {
  const requests = mockModels()
  requests.mockResolvedValueOnce(new Response(bytes('desk')))
  const pool = createModels()
  const wrong = fixture('chair')
  await expect(wrong.finish(pool)).rejects.toThrow('chair.glb')
  expect(wrong.scene.children).toHaveLength(0)
  expect(pool.stats().entries).toBe(0)
  const next = fixture('chair')
  await next.finish(pool)
  expect(next.scene.getObjectByName('blender/chair:')).toBeDefined()
  expect(requests).toHaveBeenCalledTimes(2)
  next.dispose()
})

it('last lease aborts the decoder, a retry remains independent of late failure', async () => {
  const first = Promise.withResolvers<string>()
  const started = Promise.withResolvers<AbortSignal>()
  const decode = vi.fn(async (url: string, signal: AbortSignal) => {
    started.resolve(signal)
    return url
  }).mockImplementationOnce(async (_, signal) => {
    started.resolve(signal)
    return first.promise
  })
  const destroy = vi.fn()
  const pool = new AssetPool({ picture: '/image.jpg' }, decode, destroy)
  const one = pool.acquire('picture'), two = pool.acquire('picture')
  const pending = Promise.allSettled([one.ready, two.ready])
  const signal = await started.promise
  one.dispose()
  one.dispose()
  expect(signal.aborted).toBe(false)
  two.dispose()
  expect(signal.aborted).toBe(true)
  const next = pool.acquire('picture')
  await expect(next.ready).resolves.toBe('/image.jpg')
  first.reject(Error('aborted'))
  expect((await pending).map(r => r.status)).toEqual(['rejected', 'rejected'])
  expect(pool.stats()).toEqual({ entries: 1, references: 1, loading: 0 })
  expect(destroy).not.toHaveBeenCalled()
  next.dispose()
  expect(destroy).toHaveBeenCalledExactlyOnceWith('/image.jpg')
  expect(() => pool.acquire('toString' as 'picture')).toThrow('Unknown asset ID')
  pool.dispose()
  expect(() => pool.acquire('picture')).toThrow('closed')
})

it('cancels the scene image and ignores its late decode', async () => {
  const decoded = Promise.withResolvers<void>()
  const remove = vi.fn()
  vi.stubGlobal('Image', class {
    removeAttribute = remove
    decode = () => decoded.promise
  })
  const kit = new Kit(levels[0], [])
  const map = kit.image('/outside.jpg')
  expect(kit.image('/outside.jpg')).toBe(map)
  const controller = new AbortController()
  const done = kit.finish(createModels(), controller.signal)
  controller.abort()
  decoded.resolve()
  await expect(done).rejects.toMatchObject({ name: 'AbortError' })
  expect(remove).toHaveBeenCalledExactlyOnceWith('src')
  expect(map.image).toBeNull()
  expect(kit.scene.children).toHaveLength(0)
})
