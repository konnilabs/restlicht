// Dev-only sight line through five open portals. The real campaign renderer,
// loader, culling, tone mapping and quality switches remain in the test path.
import { BoxGeometry, InstancedMesh, Mesh, MeshBasicMaterial } from 'three'
import { View } from '../../src/view'
import { pose } from '../../src/levels'
import { renderCampaign } from '../../src/renderCampaign'
import type { CampaignLevel, Instance } from '../../src/campaign'
import type { Options } from '../../src/types'

const canvas = document.querySelector('canvas')!
const view = new View(canvas)
const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!

function compare(image: Uint8ClampedArray, base: Uint8ClampedArray) {
  let pixels = 0
  for (let i = 0; i < base.length; i += 4)
    if (
      Math.max(
        Math.abs(base[i] - image[i]),
        Math.abs(base[i + 1] - image[i + 1]),
        Math.abs(base[i + 2] - image[i + 2])
      ) > 5
    )
      pixels++
  return pixels
}

async function measure(choice: Pick<Instance, 'origin' | 'model' | 'lods'>, threshold: number) {
  const size = 7.5,
    x = size / 2,
    z = size / 2,
    depth = size * 6
  const desk = {
    ...choice,
    id: 'target',
    role: 'desk',
    mount: 'floor/0',
    room: 0,
    x,
    y: 0,
    z,
    yaw: 0,
    scale: 1,
  }
  const level: CampaignLevel = {
    id: 'office',
    name: 'Sichtachse',
    seed: 1,
    version: 1,
    time: '21:17',
    width: size,
    depth,
    ceiling: 3.06,
    walls: [],
    obstacles: [],
    start: pose(x, depth - z),
    exit: pose(x, 1.1),
    campaign: {
      id: 'office-lod',
      title: '',
      slot: 1,
      difficulty: '',
      revision: '',
      schema: 1,
      generator: 1,
      rules: 1,
      inventory: '',
      rooms: [],
      portals: [],
      spawn: 5,
      goal: 0,
      instances: choice.origin === 'blender' ? [desk] : [],
      lights: [],
      trigger: { x, z: 0.9, w: 2.42, d: 0.4 },
    },
  }
  for (let id = 0; id < 6; id++) {
    const center = id * size + z
    const c = level.campaign
    c.rooms.push({ id, x, z: center, w: size, d: size, zone: 'passage' })
    c.instances.push({
      id: 'lamp/' + id,
      role: 'panel',
      model: 'panel',
      mount: 'ceiling/' + id,
      room: id,
      origin: 'blender',
      lods: ['panel'],
      x,
      z: center,
      y: level.ceiling,
      yaw: 0,
      scale: 1,
    })
    c.lights.push({
      x,
      z: center,
      y: level.ceiling - 0.076,
      mount: 'lamp/' + id,
      color: 0xadddff,
      power: 31,
      range: 6.45,
      recessed: true,
    })
    level.walls.push({ id: 'east' + id, surface: 'solid', x: size, z: center, w: 0.2, d: size })
    if (!id) continue
    c.portals.push({ a: id - 1, b: id, x, z: id * size, w: 3.8, d: 0.2 })
    for (const sign of [-1, 1]) {
      const w = (size - 3.8) / 2
      level.walls.push({
        id: id + '/' + sign,
        surface: 'solid',
        x: x + sign * (w / 2 + 1.9),
        z: id * size,
        w,
        d: 0.2,
      })
    }
  }
  const k = renderCampaign(level)
  const proxy = new Mesh(new BoxGeometry(3.48, 0.79, 1.03), new MeshBasicMaterial({ color: 0xff0099 }))
  proxy.position.set(x, 0.395, z)
  proxy.name = 'three/desk'
  let proxiesDrawn = 0
  proxy.onBeforeRender = () => {
    proxiesDrawn++
  }
  try {
    await k.finish()
    const targets: InstancedMesh[] = []
    const slots = new Set<string>()
    k.scene.traverse((obj) => {
      if (!(obj instanceof Mesh) || obj.userData.model !== desk.role) return
      if (obj instanceof InstancedMesh && obj.userData.source === 'blender') {
        targets.push(obj)
        obj.onBeforeRender = () => {
          if (obj.count) slots.add(obj.material.name)
        }
      } else
        obj.onBeforeRender = () => {
          proxiesDrawn++
        }
    })
    const options: Options = { quality: 'Hoch', calm: true, sound: false, footsteps: false, developer: false, fov: 70, bob: 0, sensitivity: 1 }
    view.use(k, options)
    const samples = []
    const hidden: Uint8ClampedArray[] = []
    const render = (distance: number) => {
      const p = pose(x, z + distance, 0, -Math.atan(1.02 / distance))
      view.render(p, performance.now())
      read.canvas.width = canvas.width
      read.canvas.height = canvas.height
      read.drawImage(canvas, 0, 0)
      return read.getImageData(0, 0, canvas.width, canvas.height).data
    }
    for (const quality of ['Hoch', 'Sparsam'] as const) {
      view.configure({ ...options, quality })
      for (const distance of [2, 12, 36]) {
        // Positive control. Submit the competing box once per camera, to
        // demonstrate that a proxy would be counted even at the far camera.
        k.scene.add(proxy)
        render(distance)
        if (!proxiesDrawn) throw Error('Ersatzmodell außerhalb der Sichtachse')
        k.scene.remove(proxy)
        proxiesDrawn = 0
        if (choice.origin !== 'blender' && distance >= threshold) k.scene.add(proxy)
        slots.clear()
        const image = render(distance)
        const actualSlots = [...slots].sort()
        const count = targets.reduce((n, t) => n + (t.visible ? t.count : 0), 0)
        for (const t of targets) t.visible = false
        const base = render(distance)
        const changedPixels = compare(image, base)
        hidden.push(base)
        samples.push({
          quality,
          distance,
          width: canvas.width,
          height: canvas.height,
          hdr: view.stats().hdr,
          visiblePrimitives: count,
          materialSlots: actualSlots,
          proxiesDrawn,
          changedPixels,
          residualPixels: -1,
        })
        for (const t of targets) t.visible = true
      }
    }
    // A competing box could also be merged into an unlabelled architecture
    // batch. Independently rebuild the same sight line without any desk and
    // require pixel equivalence with the GLB-only suppression above.
    const empty = structuredClone(level)
    empty.campaign.instances = empty.campaign.instances.filter((i) => i.id !== desk.id)
    const blank = renderCampaign(empty)
    await blank.finish()
    view.use(blank, options)
    for (const [i, s] of samples.entries()) {
      view.configure({ ...options, quality: s.quality })
      s.residualPixels = compare(hidden[i], render(s.distance))
    }
    return samples
  } finally {
    proxy.geometry.dispose()
    proxy.material.dispose()
    if (view.world) view.clear()
    else k.dispose()
  }
}
Object.assign(window, { measure })
