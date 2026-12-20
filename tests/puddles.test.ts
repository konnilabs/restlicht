import { Matrix4, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, type WebGLRenderer, type WebGLProgramParametersWithUniforms } from 'three'
import { expect, it } from 'vitest'
import { FallingDrops, outlets } from '../src/condensate'
import { dropAge, recording, synthetic } from '../src/drops'
import { Puddles, reflectedCamera } from '../src/puddles'

it('projiziert Gitter, Rohr und Leuchte bei beiden Augenhöhen an ihren Spiegelpunkt', () => {
  const mirror = new PerspectiveCamera()
  const lights = [new Vector3(23.71, 2.34, 24.59), new Vector3(21.75, 2.83, 26), new Vector3(18.34, 2.1, 23.3)]
  for (const height of [1.02, 1.62]) {
    const eye = new Vector3(18.69, height, 25.38)
    reflectedCamera(mirror, eye)
    for (const light of lights) {
      // Sight line from the real camera to the virtual image behind the floor.
      const surface = eye.clone().lerp(light.clone().multiply(new Vector3(1, -1, 1)), height / (height + light.y))
      expect(surface.y).toBeCloseTo(0)
      const pixel = light.clone().project(mirror)
      expect(pixel.x).toBeCloseTo(2 * (surface.x - 18.14) / 4.3 - 1, 6)
      expect(pixel.y).toBeCloseTo(2 * (surface.z - 22.2) / 5.55 - 1, 6)
      expect(surface.project(mirror).z).toBeCloseTo(-1, 6)
    }
  }
})

it('startet Wellen zu den Tropfen beider Tonspuren auch nach mehreren Schleifen', () => {
  for (const track of [recording, synthetic]) {
    for (const [i, start] of track.onsets.entries()) {
      const t = (start + 4 * track.duration) / track.rate
      expect(dropAge(track, t - 0.01, i)).toBeGreaterThan(10)
      expect(dropAge(track, t + 0.23, i)).toBeCloseTo(0.23, 6)
    }
  }
})

it('spiegelt nur bei sichtbarer Fläche und geänderter Position oder Grafikstufe erneut', () => {
  const floor = new MeshBasicMaterial()
  const water = new Puddles(floor)
  const camera = new PerspectiveCamera(65, 16 / 9, 0.038, 105)
  const scene = new Scene()
  const sizes: number[] = []
  const renderer = {
    extensions: { has: () => true },
    getRenderTarget: () => null,
    setRenderTarget: (target: { width: number } | null) => {
      if (target) sizes.push(target.width)
    },
    render: () => expect(floor.visible).toBe(false),
  } as unknown as WebGLRenderer
  camera.position.set(20, 1.62, 28.5)
  camera.lookAt(20, 0, 25)
  water.update(renderer, scene, camera, 1, 0)
  expect(floor.visible).toBe(true)
  camera.lookAt(21, 0, 25)
  water.update(renderer, scene, camera, 1, 0.1)
  expect(sizes).toEqual([768])
  camera.position.y = 1.02
  water.update(renderer, scene, camera, 1, 0.2)
  water.update(renderer, scene, camera, 0, 0.3)
  expect(sizes).toEqual([768, 768, 320])
  camera.position.z = 30
  camera.lookAt(20, 1, 32)
  water.update(renderer, scene, camera, 0, 0.4)
  camera.position.set(3, 1.6, 3)
  camera.lookAt(20, 0, 25)
  water.update(renderer, scene, camera, 0, 0.5)
  expect(sizes).toHaveLength(3)
  water.dispose()
  floor.dispose()
})

it('erzeugt Schrittwellen im Wasser und lässt trockene Laufwege frei', () => {
  const floor = new MeshBasicMaterial()
  const water = new Puddles(floor)
  const shader = { uniforms: {}, fragmentShader: '' } as WebGLProgramParametersWithUniforms
  water.bind(shader)
  const steps: Vector3[] = shader.uniforms.uSteps.value
  water.step(19.95, 30.28, 1)
  water.step(20.7, 26.9, 2)
  expect(steps.every(s => s.z < 0)).toBe(true)
  water.step(20.12, 25.33, 3)
  expect(steps.filter(s => s.z >= 0)).toEqual([new Vector3(20.12, 25.33, 3)])
  water.dispose()
  floor.dispose()
})

it('lässt die Tropfen im Takt beider Tonspuren fallen und löst die Wellen unter dem richtigen Auslass aus', () => {
  const floor = new MeshBasicMaterial()
  const water = new Puddles(floor)
  const shader = { uniforms: {}, fragmentShader: '' } as WebGLProgramParametersWithUniforms
  water.bind(shader)
  const rings: Vector3[] = shader.uniforms.uDrops.value
  const scene = new Scene()
  const height = 2.715
  const drops = new FallingDrops(height)
  water.falling = drops
  scene.add(drops)
  const camera = new PerspectiveCamera(55, 16 / 9, 0.038, 105)
  // Looking up must keep the drops moving without rendering an invisible floor.
  camera.position.set(19, 1.62, 26)
  camera.lookAt(20, 3, 25)
  let elapsed = 0
  const step = (time: number, index: number, loop: typeof recording) => {
    water.clock = () => ({ loop, time })
    water.update({} as WebGLRenderer, scene, camera, 1, elapsed++)
    const matrix = new Matrix4()
    drops.getMatrixAt(index, matrix)
    const center = new Vector3().setFromMatrixPosition(matrix)
    const radius = new Vector3().setFromMatrixScale(matrix).y
    expect(center.x).toBeCloseTo(outlets[index][0], 5)
    expect(center.z).toBeCloseTo(outlets[index][1], 5)
    return { top: center.y + radius, bottom: center.y - radius }
  }
  expect(step(0, 0, recording).top).toBeCloseTo(height, 5)
  for (const loop of [recording, synthetic]) {
    for (const [i, onset] of loop.onsets.entries()) {
      const t = (loop.duration + onset) / loop.rate
      const index = i % 2
      const [x, z] = outlets[index]
      const halfway = step(t - 0.35, index, loop)
      expect(halfway.bottom).toBeGreaterThan(0)
      expect(halfway.top).toBeLessThan(height)
      expect(step(t - 0.00001, index, loop).bottom).toBeCloseTo(0, 3)
      expect(step(t + 0.001, index, loop).top).toBeCloseTo(height, 5)
      expect(rings.some(r => r.distanceTo(new Vector3(x, z, 0.001)) < 1e-5)).toBe(true)
    }
  }
  water.dispose()
  floor.dispose()
  drops.geometry.dispose()
  for (const mat of [drops.material].flat()) mat.dispose()
  drops.dispose()
})
