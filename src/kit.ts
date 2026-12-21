import { LocalIllumination } from '@engine/illumination'
import { profiles, qualities } from '@engine/lighting'
import { finishProfile, modelProfile } from './materials'
import { lightGradients, shadeInstance } from './incident'
import { Visibility } from './visibility'
import type { CampaignLevel, ModelId } from './campaign'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Lease } from '@engine/assets'
import { collectResources, disposeTree, type Resource } from '@engine/three'
import { createModels } from './modelAssets'
import { models } from '../public/assets/models/manifest.json'
import { doorProjection, sunProjection } from './projection'
import { Lighting, taskLight, type Lamp } from './light'
import { paint, texture, type Finish } from './textures'
import { controllerPrint } from './controllerPrint'
import { copierDisplay } from './copierDisplay'
import { monitorGlass } from './workstation'
import { contactShadows } from './shadows'
import { departureBoard } from './wayfinding'
import { panelEmission } from './panel'
import { partitionFinish } from './partition'
import { pillarFinish } from './pillar'
import { doorFinish } from './sidedoor'
import { hoseFinish } from './hosereel'
import { clockFinish } from './wallclock'
import { clampFinish } from './pipeclamp'
import { sizerFinish } from './sizer'
import { towerFinish } from './airfield'
import { padFinish } from './notepad'
import { lightstripFinish } from './lightstrip'
import { guardFinish } from './cornerguard'
import { tugFinish } from './tug'
import { condensateFinish } from './condensate'
import { phoneFinish } from './phone'
import { ceilingventFinish } from './ceilingvent'
import { chargebenchFinish } from './chargebench'
import { junctionboxFinish } from './junctionbox'
import { beaconFinish } from './beacon'
import { shredderFinish } from './shredder'
import { upperclampFinish } from './upperclamp'
import { speakerFinish } from './speaker'
import { archiveboxFinish } from './archivebox'
import { hoistFinish } from './hoist'
import { coatrackFinish } from './coatrack'
import { lockersFinish } from './lockers'
import { pumpsignFinish } from './pumpsign'
import { tasklampFinish } from './tasklamp'
import { suitcaseFinish } from './suitcase'
import { ladderFinish } from './ladder'
import { timeclockFinish } from './timeclock'
import { airstairsFinish } from './airstairs'
import { coolerFinish } from './cooler'
import { gatemicFinish } from './gatemic'
import { bellowsFinish } from './bellows'
import { cablereelFinish } from './cablereel'
import { grilleFinish } from './grille'
import { kioskFinish } from './kiosk'
import { sleeveFinish } from './pipesleeve'
import { pinboardFinish } from './pinboard'
import { mugFinish, mugShadows } from './mug'
import { officeInserts, printMaterial } from './officePrint'
import { traverseFinish } from './traverse'
import { Puddles } from './puddles'
import { recessedFloor } from './floor'
import type { Level, Rect } from './types'

type Placement = { matrix: T.Matrix4; tint: T.Color; sampleY: number }

// Sample the visible subject, even when the transform is on a distant mounting surface.
const lightSampleOffset: Partial<Record<ModelId, number>> = {
  flipclock: models.flipclock.anchors.front[1],
  hoist: models.hoist.anchors.badge[1],
  coatrack: models.coatrack.anchors.rail[1],
  lockers: 0,
  pumpsign: 0,
  tasklamp: models.tasklamp.anchors.elbow[1],
  suitcase: 0.1,
  ladder: models.ladder.anchors.guard[1],
  timeclock: models.timeclock.anchors.dial[1],
  cooler: 0.9,
  gatemic: 0.2,
  cablereel: models.cablereel.anchors.front[1],
  archivebox: models.archivebox.dimensions[1] / 2,
}
export class Kit {
  private visibility?: Visibility
  scene = new T.Scene()
  lights: Lighting
  readonly local = new LocalIllumination()
  private active?: Lamp
  private panel?: Lamp
  beam = false
  puddles?: Puddles
  switch = { value: 0 }
  elapsed = { value: 0 }
  high = { value: 1 }
  motion: ((x: number, z: number, dt: number) => void)[] = []
  private batches = new Map<string, T.BufferGeometry[]>()
  private mats = new Map<string, T.Material>()
  private models = new Map<string, { name: ModelId; items: Placement[] }>()
  private cache = new Map<string, T.Texture>()
  private images = new Map<string, T.Texture>()
  private leases: Lease<T.Group>[] = []
  private borrowed = new Set<Resource>()
  private lifetime = new AbortController()
  private started = false
  constructor(
    public level: Level,
    lamps: Lamp[]
  ) {
    this.lights = new Lighting(level, lamps)
    if (level.campaign) {
      this.panel = lamps.find(l => l.switchable)
      this.switch.value = 1
      this.visibility = new Visibility(level as CampaignLevel)
      this.motion.push((x, z) => this.visibility!.update(x, z))
    }
    const ambient = level.id === 'airport' ? 1.65 : level.id === 'office' ? 1.1 : 0.88
    const sun = new T.DirectionalLight(level.id === 'airport' ? 0xffd5a5 : 0xbadfff, ambient)
    sun.position.set(6, 5, -4)
    this.scene.add(new T.HemisphereLight(0xebf6ff, 0x646371, ambient), sun)
    const fog = level.id === 'airport' ? 0x909db2 : level.id === 'tunnels' ? 0x203138 : 0x263346
    this.scene.background = new T.Color(fog)
    this.scene.fog = new T.FogExp2(fog, level.id === 'tunnels' ? 0.039 : 0.021)
  }
  togglePanel() {
    if (this.panel) this.switch.value = 1 - this.switch.value
  }
  updateLight(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
    const size = profiles[qualities[this.high.value]].shadowSize
    if (size && !this.beam) this.active = this.lights.nearest(camera.position, this.active)
    const power = this.active?.switchable && !this.beam ? this.switch.value : 1
    this.local.update(renderer, this.scene, size, this.active, this.beam ? camera : undefined,
      this.visibility?.revision ?? 0, power)
  }
  private surface(kind: Finish | 'plain') {
    const map = kind === 'plain' ? null : texture(kind)
    if (map) this.cache.set(kind, map)
    const mat = new T.MeshBasicMaterial({ map, vertexColors: true })
    if (kind === 'wet' && !this.level.campaign) this.puddles = new Puddles(mat)
    const spec = kind === 'wet' || kind === 'terrazzo'
    mat.customProgramCacheKey = () => (this.level.campaign ? kind + '-campaign' : kind)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPower = this.switch
      shader.vertexShader =
        'attribute vec3 extra; uniform float uPower; varying vec3 vSurface;\n' + shader.vertexShader
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n vColor.rgb+=extra*uPower; vSurface=position;'
      )
      if (kind === 'carpet' && !this.level.campaign) {
        shader.fragmentShader = 'varying vec3 vSurface;\n' + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          doorProjection + '\n#include <opaque_fragment>'
        )
      }
      if (spec) {
        if (kind === 'wet') this.puddles?.bind(shader)
        shader.fragmentShader = 'varying vec3 vSurface;\n' + shader.fragmentShader
        const airport = kind === 'terrazzo'
        if (airport && this.level.campaign) {
          shader.uniforms.uDawn = { value: this.images.get('/assets/airfield/dawn.jpg') }
          shader.uniforms.uGlazing = { value: new T.Vector3(this.level.width, this.level.ceiling, this.level.depth) }
          shader.uniforms.uDetail = this.high
          shader.vertexShader = 'attribute float glazing; varying float vGlazing;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\n vGlazing = glazing;'
          )
          shader.fragmentShader = 'varying float vGlazing; uniform sampler2D uDawn; uniform vec3 uGlazing; uniform float uDetail;\n' + shader.fragmentShader
        }
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 V=normalize(cameraPosition-vSurface);
          float detail=texture2D(map,vMapUv*0.47).r;
          vec3 R=reflect(-V,vec3(0.,1.,0.));
          float gloss=pow(1.-clamp(V.y,0.,1.),2.)*(0.25+detail*0.7);
          ${
            this.level.campaign
              ? airport
                ? `
                outgoingLight += vec3(.055,.078,.115) * gloss;
                // Project the specular ray into the actual glass frontage. Only
                // receivers with an unblocked sky sample can reflect the dawn.
                if (uDetail>.5 && vGlazing>0. && R.x>.01) {
                  vec3 at = vSurface + R*((uGlazing.x-vSurface.x)/R.x);
                  float rib = abs(mod(at.z+1.25,2.5)-1.25);
                  float blur = mix(.29,.13,uDetail-1.);
                  float pane = smoothstep(.08,.08+blur,rib) * smoothstep(.08,.08+blur,abs(at.y-3.68));
                  pane *= smoothstep(.08,.35,at.y) * (1.-smoothstep(uGlazing.y-.3,uGlazing.y,at.y));
                  pane *= step(0.,at.z)*step(at.z,uGlazing.z);
                  float a = atan(R.z,R.x);
                  float centre = 1.-.405285*a*a;
                  vec2 skyUv = vec2(.5+a*(.399-.034*a*a)-.116*centre*centre,.385+1.16*R.y);
                  vec3 sky = texture2D(uDawn,skyUv,3.-uDetail).rgb;
                  outgoingLight += sky*vGlazing*pane*gloss*1.35;
                }`
                : 'outgoingLight += (0.25+1.2*detail*detail)*outgoingLight*gloss*1.6;'
              : airport
                ? `
          ${sunProjection}
          if(vSurface.x>15. && vSurface.z>10. && R.x>0.01) {
            vec3 hit=vSurface+R*((30.-vSurface.x)/R.x);
            float stripe=smoothstep(0.06,0.22,abs(mod(hit.z+1.4-10.+detail*0.17,2.8)-1.4));
            float window=step(10.,hit.z)*step(hit.z,38.)*(1.-smoothstep(6.6,7.5,hit.y));
            outgoingLight+=vec3(1.,.72,.47)*gloss*window*(.22+.52*stripe);
          }`
                : `
          outgoingLight += (0.25+1.2*detail*detail)*outgoingLight*gloss*1.6;
          outgoingLight = wetConcrete(outgoingLight, vSurface.xz, V);
          `
          }
          #include <opaque_fragment>
        `
        )
      }
    }
    this.local.bind(mat, finishProfile(kind).light)
    return mat
  }
  private add(geo: T.BufferGeometry, color: number, kind: Finish | 'plain' = 'plain', glow = 0) {
    const p = geo.getAttribute('position'),
      n = geo.getAttribute('normal')
    const base = new T.Color(color)
    const col = new Float32Array(p.count * 3),
      extra = new Float32Array(p.count * 3)
    const glazing = kind === 'terrazzo' && this.level.campaign ? new Float32Array(p.count) : null
    const spatial = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!)
    const center = spatial.getCenter(new T.Vector3())
    const key = [kind, Math.floor(center.x / 12), Math.floor(center.z / 12)].join('/')
    if (!this.mats.has(kind)) this.mats.set(kind, this.surface(kind))
    if (!this.batches.has(key)) this.batches.set(key, [])
    for (let i = 0; i < p.count; i++) {
      if (glow > 0) {
        base.toArray(col, 3 * i)
        col[3 * i] *= glow
        col[3 * i + 1] *= glow
        col[3 * i + 2] *= glow
        continue
      }
      const c = this.lights.sample(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))
      if (glazing) glazing[i] = this.lights.glazing
      c.multiply(base).toArray(col, 3 * i)
      this.lights.extra.multiply(base).toArray(extra, 3 * i)
    }
    if (glazing) geo.setAttribute('glazing', new T.BufferAttribute(glazing, 1))
    geo.setAttribute('color', new T.BufferAttribute(col, 3))
    geo.setAttribute('extra', new T.BufferAttribute(extra, 3))
    this.batches.get(key)!.push(geo)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, glow = 0, rotY = 0, rotZ = 0) {
    const geo = new T.BoxGeometry(w, h, d)
    if (rotZ) geo.rotateZ(rotZ)
    if (rotY) geo.rotateY(rotY)
    this.add(geo.translate(x, y, z), color, 'plain', glow)
  }
  tube(geo: T.TorusGeometry | T.CylinderGeometry, color: number) {
    this.add(geo, color)
  }
  pipe(
    x: number,
    y: number,
    z: number,
    r: number,
    len: number,
    axis: 'x' | 'y' | 'z',
    color: number,
    glow = 0,
    top = r
  ) {
    const geo = new T.CylinderGeometry(top, r, len, 14, Math.ceil(len / 0.48))
    if (axis === 'x') geo.rotateZ(Math.PI / 2)
    if (axis === 'z') geo.rotateX(Math.PI / 2)
    this.add(geo.translate(x, y, z), color, 'plain', glow)
  }
  plane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry: number,
    rx: number,
    col: number,
    kind: Finish,
    tile: number,
    res = 0.2,
    floorOpenings: readonly Rect[] = []
  ) {
    const geo = floorOpenings.length
      ? recessedFloor(w, h, res, floorOpenings)
      : new T.PlaneGeometry(w, h, Math.ceil(w / res), Math.ceil(h / res))
    const uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile)
    this.add(geo.rotateX(rx).rotateY(ry).translate(x, y, z), col, kind)
  }
  image(path: string) {
    const existing = this.images.get(path)
    if (existing) return existing
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    this.cache.set(path, map)
    this.images.set(path, map)
    return map
  }
  private async loadImage(path: string, map: T.Texture) {
    const { signal } = this.lifetime
    const image = new Image()
    const cancel = () => image.removeAttribute('src')
    signal.addEventListener('abort', cancel, { once: true })
    try {
      image.src = path
      await image.decode()
      signal.throwIfAborted()
      map.image = image
      map.needsUpdate = true
    } catch (cause) {
      signal.throwIfAborted()
      throw Error('Bild konnte nicht geladen werden (' + path + ').', { cause })
    } finally {
      signal.removeEventListener('abort', cancel)
    }
  }
  picture(map: T.Texture, x: number, y: number, z: number, w: number, h: number, yaw = 0, strength = 1) {
    const mat = new T.MeshBasicMaterial({ map, color: new T.Color().setScalar(strength) })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    this.scene.add(mesh)
  }
  label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw = 0,
    bg = '#18202a',
    fg = '#ffffff',
    strength = 0.78
  ) {
    const width = Math.round((192 * w) / h)
    this.picture(
      paint(width, 192, (g) => {
        g.fillStyle = bg
        g.fillRect(0, 0, width, 192)
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillStyle = fg
        g.font = '600 112px "Manrope Variable", sans-serif'
        g.fillText(text, width / 2, 92, width * 0.88)
      }),
      x,
      y,
      z,
      w,
      h,
      yaw,
      strength
    )
  }
  model(
    name: ModelId,
    x: number,
    y: number,
    z: number,
    yaw = 0,
    variant = '',
    scale: number | [number, number, number] = 1,
    pitch = 0
  ) {
    const key = name + ':' + variant
    if (!this.models.has(key)) this.models.set(key, { name, items: [] })
    const matrix = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
    if (pitch) matrix.multiply(new T.Matrix4().makeRotationX(pitch))
    if (scale !== 1)
      matrix.scale(typeof scale === 'number' ? new T.Vector3().setScalar(scale) : new T.Vector3(...scale))
    const sampleY = Math.max(0.6, y + (lightSampleOffset[name] ?? -0.18))
    const tint = this.lights.sample(x, sampleY, z).clone()
    tint.addScalar(this.lights.probes ? 0.125 : 0.19)
    if (name === 'vent') tint.setRGB(0.34, 0.41, 0.51)
    if (name === 'beacon' || name === 'airstairs') tint.setScalar(1) // Outside the terminal lighting grid.
    if (name === 'pillar') tint.setScalar(1) // The pillar shader samples the sun across its full height.
    if (name === 'cart') tint.addScalar(0.23) // Diffuse spill from the glazing behind B6.
    if (name === 'crate' || name === 'controller' || name === 'hoist' || name === 'cablereel') {
      // Keep the steel fittings readable outside the pools of amber light.
      tint.addScalar(0.22)
    }
    tint.setRGB(Math.min(1.9, tint.r), Math.min(1.9, tint.g), Math.min(1.9, tint.b))
    this.models.get(key)!.items.push({ matrix, tint, sampleY })
  }
  async finish(pool = createModels(), signal?: AbortSignal) {
    this.lifetime.signal.throwIfAborted()
    if (this.started) throw Error('Szene bereits geladen.')
    this.started = true
    const cancel = () => this.dispose()
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      signal?.throwIfAborted()
      this.mergeBatches()
      const sources = new Map<ModelId, T.Group>()
      const names = new Set(Array.from(this.models.values(), (m) => m.name))
      const jobs = Array.from(names, async (name) => {
        try {
          const lease = pool.acquire(name)
          this.leases.push(lease)
          const source = await lease.ready
          this.lifetime.signal.throwIfAborted()
          collectResources(source, this.borrowed)
          sources.set(name, source)
        } catch (cause) {
          this.lifetime.signal.throwIfAborted()
          throw Error('Modell fehlt oder ist beschädigt (' + name + '.glb).', { cause })
        }
      })
      for (const [path, map] of this.images) jobs.push(this.loadImage(path, map))
      await Promise.all(jobs)
      this.lifetime.signal.throwIfAborted()
      this.mount(sources)
    } catch (error) {
      this.dispose()
      throw error
    } finally {
      signal?.removeEventListener('abort', cancel)
    }
  }
  private mergeBatches() {
    for (const [key, geos] of this.batches) {
      const geom = mergeGeometries(geos)
      const mesh = new T.Mesh(geom, this.mats.get(key.split('/')[0]))
      if (this.visibility) {
        geom.computeBoundingBox()
        this.visibility.batch(mesh, geom.boundingBox!)
      }
      this.local.cast(mesh)
      this.scene.add(mesh)
      geos.forEach((g) => g.dispose())
    }
    this.batches.clear()
  }
  private mount(sources: ReadonlyMap<ModelId, T.Group>) {
    const visibility = this.visibility
    const campaign = this.level.campaign
    let inserts: T.MeshBasicMaterial | undefined
    for (const [key, { name, items }] of this.models) {
      const source = sources.get(name)!
      const variant = key.split(':')[1]
      const rooms = visibility ? items.map(({ matrix }) =>
        visibility.at(matrix.elements[12], matrix.elements[14])) : []
      if (name === 'mug') {
        const shadows = mugShadows(items)
        visibility?.instances(shadows, rooms)
        this.scene.add(shadows)
      }
      if (visibility && campaign && (name === 'cabinet' || name === 'tray')) {
        inserts ??= printMaterial()
        const contents = rooms.map((id) => name === 'tray' ? 'tray' :
          campaign.rooms[id]?.zone === 'feature' ? 'supplies' : 'archive')
        for (const kind of new Set(contents)) {
          const matches = (_: unknown, i: number) => contents[i] === kind
          const labels = officeInserts(source, inserts, kind, items.filter(matches))
          visibility.instances(labels, rooms.filter(matches))
          this.scene.add(labels)
        }
      }
      if (
        name === 'phone' ||
        name === 'workstation' ||
        name === 'cart' ||
        name === 'pedestal' ||
        name === 'gateplate' ||
        name === 'junctionbox' ||
        name === 'speaker' ||
        name === 'archivebox' ||
        name === 'timeclock' ||
        name === 'cooler' ||
        name === 'gatemic' ||
        name === 'cablereel' ||
        name === 'tasklamp' ||
        name === 'coatrack' ||
        name === 'lockers' ||
        name === 'shredder' ||
        name === 'beacon' ||
        name === 'pillar' ||
        name === 'sizer'
      )
        this.scene.add(contactShadows(name, source, items))
      const exterior = ['beacon','vent','tower','trailer','tug','airstairs'].includes(name)
      const fixture = ['panel','lightstrip','cage','exit'].includes(name)
      const gradient = exterior || fixture || name === 'traverse' || name === 'pillar'
        ? undefined : lightGradients(items, this.lights)
      if (gradient) {
        this.cache.set('irradiance/' + key, gradient)
        visibility?.lighting(gradient, rooms)
      }
      source.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        const mat = o.material.clone() as T.MeshStandardMaterial
        if (mat.name === 'PanelLight' || mat.name === 'PanelFrame') {
          const update = panelEmission(mat, variant, this.switch)
          if (this.panel && variant === 'auto') mat.emissive.setHex(taskLight)
          if (variant === 'auto') this.motion.push(update)
        }
        if (mat.name === 'ControllerPrint') {
          mat.map = controllerPrint()
          mat.map.flipY = false
          mat.map.wrapS = mat.map.wrapT = T.ClampToEdgeWrapping
          mat.color.setScalar(1.45)
        }
        if (!this.lights.probes && mat.name.startsWith('Cabinet')) {
          // Local fill from the window or the copy-room panel, without extra scene lights.
          mat.customProgramCacheKey = () => 'cabinet-fill'
          mat.onBeforeCompile = (shader) => {
            const varying = 'varying vec3 vCabinet;\n'
            shader.vertexShader =
              varying +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
               vec3 source = instanceMatrix[0].x > .5 ? vec3(-1.36,2.1,1.63) : vec3(.87,2.48,1.89);
               vCabinet = mat3(instanceMatrix) * (source - position);`
              )
            shader.fragmentShader =
              varying +
              shader.fragmentShader.replace(
                '#include <lights_fragment_end>',
                `#include <lights_fragment_end>
               float d2 = dot(vCabinet, vCabinet);
               float incoming = max(0., dot(inverseTransformDirection(normal,viewMatrix), vCabinet)) * inversesqrt(d2);
               reflectedLight.indirectDiffuse += diffuseColor.rgb * (2.65 * incoming / (1. + d2));`
              )
          }
        }
        if (name === 'phone') phoneFinish(mat)
        if (name === 'ceilingvent') ceilingventFinish(mat)
        if (name === 'chargebench') chargebenchFinish(mat)
        if (name === 'junctionbox') junctionboxFinish(mat)
        if (name === 'beacon') beaconFinish(mat)
        if (name === 'shredder') shredderFinish(mat)
        if (name === 'upperclamp') upperclampFinish(mat)
        if (name === 'speaker') speakerFinish(mat)
        if (name === 'archivebox') archiveboxFinish(mat)
        if (name === 'hoist') hoistFinish(mat)
        if (name === 'coatrack') coatrackFinish(mat)
        if (name === 'lockers') lockersFinish(mat)
        if (name === 'pumpsign') pumpsignFinish(mat, variant)
        if (name === 'tasklamp') tasklampFinish(mat)
        if (name === 'suitcase') suitcaseFinish(mat)
        if (name === 'ladder') ladderFinish(mat)
        if (name === 'timeclock') timeclockFinish(mat)
        if (name === 'airstairs') airstairsFinish(mat)
        if (name === 'cablereel') cablereelFinish(mat)
        if (name === 'cooler') coolerFinish(mat)
        if (name === 'gatemic') gatemicFinish(mat)
        if (name === 'bellows') bellowsFinish(mat)
        if (name === 'grille') grilleFinish(mat)
        if (name === 'kiosk') kioskFinish(mat)
        if (name === 'pipesleeve') sleeveFinish(mat)
        if (name === 'pinboard') pinboardFinish(mat)
        if (name === 'partition') partitionFinish(mat)
        if (name === 'pillar') pillarFinish(mat)
        if (name === 'sidedoor') doorFinish(mat)
        if (name === 'hosereel') hoseFinish(mat)
        if (name === 'wallclock') clockFinish(mat, this.switch)
        if (name === 'pipeclamp') clampFinish(mat)
        if (name === 'sizer') sizerFinish(mat)
        if (name === 'tower') towerFinish(mat)
        if (name === 'notepad') padFinish(mat)
        if (name === 'lightstrip') lightstripFinish(mat)
        if (name === 'cornerguard') guardFinish(mat)
        if (name === 'tug' || name === 'trailer') tugFinish(mat)
        if (name === 'condensate') condensateFinish(mat)
        if (name === 'mug') mugFinish(mat)
        if (mat.name.startsWith('Tray')) mat.color.multiplyScalar(2.45)
        if (mat.name === 'StationCase') mat.color.multiplyScalar(1.48)
        if (mat.name === 'StationGlass') monitorGlass(mat)
        if (mat.name === 'PlantLeaf' || mat.name === 'PlantShoot') {
          // Thin leaves pass some of the overhead light through to their underside.
          mat.customProgramCacheKey = () => 'leaf-transmission'
          mat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <lights_fragment_end>',
              `#include <lights_fragment_end>
               float underside = .5 - .5 * inverseTransformDirection(normal, viewMatrix).y;
               reflectedLight.indirectDiffuse += diffuseColor.rgb * (.12 + .25 * underside);`
            )
          }
        }
        if (mat.name === 'CageLight') {
          mat.emissive.set(0xff982f)
          mat.emissiveIntensity = 4.4
        }
        if (mat.name === 'ExitLight') {
          mat.color.setScalar(0.06)
          mat.emissive.set(0x54ffe4)
          mat.emissiveIntensity = 1.17
        }
        if (mat.name === 'CopierDisplay') {
          mat.roughness = 0.63
          mat.color.setScalar(0.005)
          mat.emissive.setScalar(1)
          mat.emissiveIntensity = 1.15
          mat.emissiveMap = copierDisplay(this.level.time)
        }
        if (mat.name === 'DepartureDisplay') {
          const map = departureBoard(variant)
          map.flipY = false
          map.wrapS = map.wrapT = T.ClampToEdgeWrapping
          mat.color.setScalar(0.005)
          mat.emissive.setScalar(1.25)
          mat.emissiveMap = map
        }
        if (mat.name === 'GateDisplay') {
          const map = paint(1024, 244, (g) => {
            g.fillStyle = '#101a21'
            g.fillRect(0, 0, 1024, 244)
            g.fillStyle = '#ffc560'
            g.fillRect(0, 0, 276, 244)
            g.fillStyle = '#08141a'
            g.font = 'bold 142px Arial'
            g.fillText(variant.slice(0, 2), 39, 175)
            g.font = 'bold 87px Arial'
            g.fillStyle = 'white'
            g.fillText('Gates', 330, 121)
            g.font = '48px Arial'
            g.fillText('Abflug', 334, 185)
            g.font = 'bold 145px Arial'
            g.fillStyle = '#ffc560'
            g.fillText(variant.slice(2), 803, 169)
          })
          map.flipY = false
          mat.color.setScalar(0.01)
          mat.emissive.setScalar(1.48)
          mat.emissiveMap = map
        }
        // traverseFinish writes the scene's per-instance lightSlope into the geometry.
        const geometry = name === 'traverse' ? o.geometry.clone() : o.geometry
        const mesh = new T.InstancedMesh(geometry, mat, items.length)
        items.forEach(({ matrix, tint }, i) => {
          mesh.setMatrixAt(i, matrix.clone().multiply(o.matrixWorld))
          mesh.setColorAt(i, tint)
        })
        if (name === 'traverse') traverseFinish(mesh, this.lights)
        const profile = modelProfile(mat.name)?.light
        if (profile) {
          mat.roughness = profile.roughness
          mat.metalness = profile.metalness
        }
        if (gradient) shadeInstance(mat, gradient, this.switch)
        if (!exterior && !fixture) {
          this.local.bind(mat, profile ?? {
            roughness: mat.roughness, metalness: mat.metalness, reflectance: .18 + .52*mat.metalness,
          }, true)
          if (!mat.transparent) this.local.cast(mesh)
        }
        mesh.name = 'blender/' + key
        mesh.userData.source = 'blender'
        mesh.userData.model = name
        visibility?.instances(mesh, rooms)
        this.scene.add(mesh)
      })
    }
  }
  dispose() {
    if (this.lifetime.signal.aborted) return
    this.lifetime.abort()
    this.local.dispose()
    this.puddles?.dispose()
    const pending = [...this.mats.values(), ...this.cache.values(), ...Array.from(this.batches.values()).flat()]
    disposeTree(this.scene, this.borrowed, pending)
    for (const lease of this.leases) lease.dispose()
    this.leases.length = 0
    this.motion.length = 0
    this.visibility = undefined
    this.borrowed.clear()
    this.cache.clear()
    this.mats.clear()
    this.models.clear()
    this.images.clear()
    this.batches.clear()
  }
}
