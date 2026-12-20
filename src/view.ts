import * as T from 'three'
import { ThreeSurface } from '@engine/three'
import { createModels } from './modelAssets'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { eyeHeight } from './sim'
import { Gait, type CameraMode } from './gait'
import type { Kit } from './kit'
import type { Options, Pose } from './types'

export class View {
  readonly models = createModels()
  private readonly surface: ThreeSurface
  private readonly renderer: T.WebGLRenderer
  private disposed = false
  private composer: EffectComposer | null = null
  private camera = new T.PerspectiveCamera(70, 1, 0.038, 105)
  world: Kit | null = null
  private quality = ''
  private hdr = false
  private calm = false
  private previous = 0
  private frame = 0
  private fov = 70
  private bob = 0
  private readonly gait = new Gait()
  constructor(canvas: HTMLCanvasElement) {
    this.surface = new ThreeSurface(canvas, { powerPreference: 'high-performance', antialias: true })
    this.renderer = this.surface.renderer
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.info.autoReset = false
    this.hdr = this.renderer.extensions.has('EXT_color_buffer_float')
  }
  use(world: Kit, options: Options) {
    if (this.disposed) throw Error('Ansicht bereits freigegeben.')
    this.clear()
    this.world = world
    this.renderer.toneMappingExposure = world.level.id === 'airport' ? 0.79 : 1.04
    this.configure(options)
  }
  configure(options: Options) {
    const { quality, calm } = options
    this.calm = calm
    this.bob = options.bob / 100
    this.fov = options.fov
    this.camera.fov = this.fov
    this.camera.updateProjectionMatrix()
    if (!this.world || quality === this.quality) return
    this.releasePasses()
    this.quality = quality
    this.world.high.value = +(quality === 'Hoch')
    if (this.hdr && quality === 'Hoch') {
      const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
      target.samples = 2
      this.composer = new EffectComposer(this.renderer, target)
      this.composer.addPass(new RenderPass(this.world.scene, this.camera))
      this.composer.addPass(new UnrealBloomPass(new T.Vector2(1, 1), 0.29, 0.54, 0.97))
      this.composer.addPass(new OutputPass())
    }
    this.surface.resize(
      (w, h, dpr) => {
        this.camera.aspect = w / h
        this.camera.updateProjectionMatrix()
        return Math.min(dpr, Math.sqrt(2350000 / (w * h)), 1.6) * (this.quality === 'Hoch' ? 1 : 0.73)
      },
      (width, height) => this.composer?.setSize(width, height)
    )
  }
  // Returning from a camera tour or the bobbing preview is a cut, not a stride.
  resetGait() {
    this.gait.reset()
  }
  render(p: Pose, now: number, mode: CameraMode = 'play') {
    const world = this.world
    if (!world) return
    const dt = Math.max(0, Math.min(0.08, (now - this.previous) * 0.001))
    this.previous = now
    if (!this.calm) world.elapsed.value += dt
    for (const f of world.motion) f(p.x, p.z, dt)
    const contact = this.gait.advance(p, dt, this.bob, mode)
    if (contact && !this.calm) world.puddles?.step(p.x, p.z, world.elapsed.value)
    // Keep step motion separate from the change in posture, including with bobbing off.
    const amplitude = this.gait.amount * (1 - 0.5 * p.crouch)
    const sway = Math.sin(this.gait.phase) * amplitude
    const bounce = Math.cos(this.gait.phase * 2) * amplitude
    this.camera.position.set(
      p.x + Math.cos(p.yaw) * sway * 0.038,
      eyeHeight(p.crouch) + bounce * 0.052,
      p.z - Math.sin(p.yaw) * sway * 0.038
    )
    this.camera.rotation.set(p.pitch + bounce * 0.008, p.yaw, sway * 0.017, 'YXZ')
    this.renderer.info.reset()
    world.puddles?.update(this.renderer, world.scene, this.camera, world.high.value, world.elapsed.value)
    const composer = this.composer
    this.surface.render(world.scene, this.camera, composer ? () => composer.render(dt) : undefined)
    this.frame++
    return contact
  }
  stats() {
    const { domElement: c, info } = this.renderer
    return {
      width: c.width,
      height: c.height,
      quality: this.quality,
      hdr: !!this.composer,
      eyeHeight: this.camera.position.y,
      frame: this.frame,
      calls: info.render.calls,
      triangles: info.render.triangles,
      models: this.models.stats(),
      ...info.memory,
    }
  }
  private releasePasses() {
    this.composer?.passes.forEach((p) => p.dispose())
    this.composer?.dispose()
    this.composer = null
  }
  clear() {
    this.releasePasses()
    this.world?.dispose()
    this.world = null
    this.resetGait()
    this.quality = ''
    this.renderer.renderLists.dispose()
  }
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.clear()
    this.models.dispose()
    this.surface.dispose()
  }
}
