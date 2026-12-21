import { describe, expect, it, vi } from 'vitest'
import {
  Color,
  DataTexture,
  FloatType,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three'
import { LocalIllumination } from '@engine/illumination'
import { effectiveQuality, profiles, renderScale } from '@engine/lighting'
import type { CampaignLevel } from '../src/campaign'
import { Visibility } from '../src/visibility'

function fixture() {
  const local = new LocalIllumination()
  const scene = new Scene()
  const light = { x: 1, y: 3, z: 2, color: new Color(0xffdead), range: 8 }
  const screen = new WebGLRenderTarget()
  const draw = vi.fn((_scene: Scene, camera: PerspectiveCamera) => {
    expect(camera.layers.isEnabled(29)).toBe(true)
    expect(camera.layers.isEnabled(0)).toBe(false)
  })
  const bind = vi.fn((_target: WebGLRenderTarget) => {})
  const renderer = {
    getRenderTarget: () => screen,
    setRenderTarget: bind,
    render: draw,
  } as unknown as WebGLRenderer
  function update(size = 1024, revision = 0, eye?: PerspectiveCamera, gain = 1) {
    local.update(renderer, scene, size, light, eye, revision, gain)
  }
  return { local, scene, light, screen, draw, bind, update }
}

describe('Aurora · Qualität und Schatten', () => {
  it('respektiert die Pixelgrenze und reduziert Ultra nur bei fehlender GPU-Funktion', () => {
    expect(effectiveQuality('Ultra', true, 2048)).toBe('Ultra')
    expect(effectiveQuality('Ultra', false, 4096)).toBe('Hoch')
    expect(effectiveQuality('Ultra', true, 1024)).toBe('Hoch')
    expect(effectiveQuality('Sparsam', true, 4096)).toBe('Sparsam')
    expect(renderScale('Sparsam', 100, 100, 1)).toBe(0.73)
    expect(renderScale('Ultra', 100, 100, 4)).toBe(2)
    expect(3840 * 2160 * renderScale('Ultra', 3840, 2160, 3) ** 2).toBeCloseTo(profiles.Ultra.pixels)
  })
  it('aktualisiert nur bei geänderter Geometrie, Lampe oder Auflösung und gibt Ziele frei', () => {
    const { local, update, draw, bind, light } = fixture()
    update()
    const first = bind.mock.calls[0][0]
    const released = vi.fn()
    first.addEventListener('dispose', released)
    update()
    update(1024, 0, undefined, 0)
    update()
    expect(draw).toHaveBeenCalledTimes(1)
    light.x++
    update()
    light.range++
    update()
    light.color.setHex(0xff0000)
    update()
    update(1024, 1)
    expect(draw).toHaveBeenCalledTimes(5)
    update(2048, 1)
    expect(released).toHaveBeenCalledTimes(1)
    const second = bind.mock.calls.at(-2)![0]
    expect(second.width).toBe(2048)
    second.addEventListener('dispose', released)
    update(0)
    local.dispose()
    expect(released).toHaveBeenCalledTimes(2)
  })
  it('berücksichtigt beim beweglichen Prüflicht auch die übergeordnete Kameragruppe', () => {
    const { update, draw } = fixture()
    const eye = new PerspectiveCamera()
    const parent = new Group()
    parent.add(eye)
    update(1024, 0, eye)
    update(1024, 0, eye)
    parent.position.x += 3
    update(1024, 0, eye)
    expect(draw).toHaveBeenCalledTimes(2)
    expect(draw.mock.calls[1][1].position.x).toBeCloseTo(3.08)
  })
  it('stellt das Renderziel nach einem Fehler wieder her und wiederholt den Durchlauf', () => {
    const { scene, update, bind, draw, screen, light } = fixture()
    const material = new MeshBasicMaterial()
    scene.overrideMaterial = material
    update()
    light.z += 0.5
    draw.mockImplementationOnce(() => {
      throw Error('GPU')
    })
    expect(() => update()).toThrow('GPU')
    expect(scene.overrideMaterial).toBe(material)
    expect(bind).toHaveBeenLastCalledWith(screen)
    update()
    expect(draw).toHaveBeenCalledTimes(3)
  })
  it('ordnet Licht und Instanz auch nach wiederholtem Raumwechsel gleich zu', () => {
    const level = {
      width: 8,
      depth: 4,
      walls: [],
      campaign: {
        rooms: [
          { id: 0, w: 4 },
          { id: 1, w: 4 },
        ],
        portals: [],
      },
    } as unknown as CampaignLevel
    const vis = new Visibility(level)
    const mesh = new InstancedMesh(undefined, undefined, 3)
    const data = new Float32Array(48)
    const ids = [1, 0, 1]
    ids.forEach((_, i) => {
      mesh.setMatrixAt(i, new Matrix4().makeTranslation(i + 1, 0, 0))
      data.fill(i + 1, 16 * i, 16 * i + 16)
    })
    vis.instances(mesh, ids)
    vis.lighting(new DataTexture(data, 4, 3, RGBAFormat, FloatType), ids)
    for (const x of [2, 6, 2, 6]) {
      vis.update(x, 2)
      const row = x === 2 ? [2] : [1, 3]
      expect(mesh.count).toBe(row.length)
      row.forEach((n, i) => {
        expect(data[16 * i]).toBe(n)
        expect(mesh.instanceMatrix.array[16 * i + 12]).toBe(n)
      })
    }
  })
})
