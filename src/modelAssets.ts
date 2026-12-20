import { AssetPool } from '@engine/assets'
import { disposeTree } from '@engine/three'
import { Mesh, type Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { models } from '../public/assets/models/manifest.json'
import type { ModelId } from './campaign'

type Model = { file: string; materials: string[] }

// FileLoader shares in-flight requests by URL across loading managers. A new
// scene must never inherit an aborted request from an earlier scene of the same ID.
export function createModels() {
  const loader = new GLTFLoader()
  return new AssetPool<ModelId, Model, Group>(
    models,
    async ({ file, materials }, signal) => {
      const url = '/' + file
      const response = await fetch(url, { signal })
      if (!response.ok) throw Error('HTTP ' + response.status)
      const bytes = await response.arrayBuffer()
      signal.throwIfAborted()
      const { scene } = await loader.parseAsync(bytes, url.slice(0, url.lastIndexOf('/') + 1))
      const slots = new Set<string>()
      scene.traverse((node) => {
        if (node instanceof Mesh && node.geometry.getAttribute('position')?.count) slots.add(node.material.name)
      })
      if (!slots.size || materials.some((name) => !slots.has(name))) {
        disposeTree(scene)
        throw Error('Unvollständige Modellgeometrie')
      }
      scene.updateMatrixWorld()
      return scene
    },
    disposeTree
  )
}
