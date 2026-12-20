import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ThreeSurface, disposeTree } from '@engine/three'
import { crystals, type Round } from './round'

export function board(canvas: HTMLCanvasElement) {
  const surface = new ThreeSurface(canvas, { antialias: true, alpha: true })
  const scene = new T.Scene()
  const arena = new T.Group()
  scene.add(arena)
  const camera = new T.OrthographicCamera()
  const sin = Math.sin(Math.PI / 5), cos = Math.cos(Math.PI / 5)
  camera.position.set(0, 20 * cos, 20 * sin)
  camera.lookAt(0, 0, 0)
  let vertical = false
  let frozen = false
  const direction = (x: number, z: number) => vertical ? { x: -z, z: x } : { x, z }
  surface.resize((width, height, dpr) => {
    frozen = false
    vertical = width / height < 0.83
    arena.rotation.y = vertical ? Math.PI / 2 : 0
    const unit = vertical ? Math.min(width / 9.6, height / 15.8) : Math.min(width / 13.6, height / 10.8)
    camera.left = -(camera.right = 0.5 * width / unit)
    camera.bottom = -(camera.top = 0.5 * height / unit)
    camera.updateProjectionMatrix()
    return Math.min(dpr, 2)
  })
  const key = new T.DirectionalLight(0xfffaff, 2.2)
  key.position.set(-5, 6, -2)
  scene.add(key, new T.HemisphereLight(0xcfe8ff, 0x6965fa, 1.65))
  const slab = (w: number, h: number, y: number, color: number) => {
    const tile = new T.Mesh(new RoundedBoxGeometry(w, h, w - 4, 5, 0.3), new T.MeshStandardMaterial({ color }))
    tile.position.y = y
    arena.add(tile)
  }
  slab(12.55, 0.64, -0.5, 0x293668)
  slab(12.52, 0.45, -0.34, 0x57cde4)
  slab(12.38, 0.45, -0.225, 0x1e2851)
  const grid = []
  for (let x = -5.5; x <= 5.5; x += 0.5)
    for (let z = -3.5; z <= 3.5; z += 0.5) grid.push(new T.Vector3(x, 0.01, z))
  arena.add(new T.Points(new T.BufferGeometry().setFromPoints(grid),
    new T.PointsMaterial({ size: 2, color: 0x4d609f, sizeAttenuation: false })))

  function token(shape: T.BufferGeometry, color: number) {
    const group = new T.Group()
    const body = new T.Mesh(shape, new T.MeshStandardMaterial({ color, roughness: 0.36, emissive: color, emissiveIntensity: 0.2 }))
    const shadow = new T.Mesh(new T.CircleGeometry(0.39, 36),
      new T.MeshBasicMaterial({ color: 0x080824, transparent: true, opacity: 0.52 }))
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.02
    group.add(body, shadow)
    arena.add(group)
    return { group, body }
  }
  const gem = new T.OctahedronGeometry(0.33)
  const gems = crystals.map(([x, z, color]) => {
    const item = token(gem, color)
    item.group.position.set(x, 0, z)
    item.body.scale.y = 1.4
    return item
  })
  const player = token(new T.SphereGeometry(0.36, 32, 24), 0xffffff)
  player.body.position.y = 0.39
  const halo = new T.Mesh(new T.TorusGeometry(0.55, 0.025, 8, 48), new T.MeshBasicMaterial())
  halo.position.y = 0.21
  halo.rotation.x = Math.PI / 2
  player.group.add(halo)
  return {
    direction,
    point(e: PointerEvent) {
      // The canvas spans the viewport. Invert the projection at crystal height.
      const x = (2 * e.clientX / canvas.clientWidth - 1) * camera.right
      const z = ((2 * e.clientY / canvas.clientHeight - 1) * camera.top + 0.5 * sin) / cos
      return direction(x, z)
    },
    draw(round: Readonly<Round>, paused: boolean) {
      if (frozen && paused) return
      frozen = paused
      player.group.position.set(round.x, 0, round.z)
      halo.material.color.setHex(paused ? 0xffb540 : 0x62edee)
      gems.forEach(({ group, body }, i) => {
        group.visible = !round.collected[i]
        body.rotation.y = round.time * 1.8 + i
        body.position.y = 0.55 + 0.07 * Math.sin(round.time * 3 + i)
      })
      surface.render(scene, camera)
    },
    dispose() {
      disposeTree(scene)
      surface.dispose()
    },
  }
}
