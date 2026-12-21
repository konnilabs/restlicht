import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const root = new URL('../..', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('public/assets/models/manifest.json', root), 'utf8'))
const expected = {
  chair: [0.666, 1.1, 0.659],
  copier: [1.238, 1.389, 0.829],
  panel: [1.18, 0.075, 0.58],
  bench: [2.10, 0.92, 0.78],
  sign: [2.42, 1.16, 0.153],
  valve: [0.80, 0.54, 0.45],
  cage: [0.22, 0.46, 0.24],
  exit: [2.80, 2.74, 0.40],
  workstation: [0.691, 0.539, 0.662],
  departure: [3.08, 1.80, 0.12],
  pump: [2.16, 1.84, 1.24],
  vent: [0.96, 1, 1.81],
  plant: [0.65, 1.202, 0.65],
  plant_b: [0.691, 1.551, 0.65],
  counter: [3.4, 1.44, 1.04],
  crate: [1.12, 1.12, 1.12],
  cabinet: [2.4, 2, 0.8],
  controller: [1, 0.82, 0.18],
  tower: [11.88, 29.376, 11.88],
  pedestal: [0.53, 0.654, 0.71],
  cart: [0.64, 1.07, 1.02],
  drain: [0.96, 0.12, 0.56],
  tray: [0.74, 0.3, 0.17],
  shaft: [2.6, 1.44, 0.24],
  partition: [3.49, 1.4, 0.19],
  gateplate: [1.8, 1.8, 0.07],
  traverse: [2.55, 0.56, 0.18],
  sidedoor: [1.21, 2.27, 0.116],
  pillar: [1.02, 7.25, 1.72],
  hosereel: [0.88, 0.977, 0.218],
  wallclock: [0.4, 0.4, 0.054],
  sizer: [0.88, 1.43, 0.52],
  pipeclamp: [0.092, 0.232, 0.217],
  notepad: [0.21, 0.0267, 0.2975],
  lightstrip: [2.98, 0.0915, 0.18],
  cornerguard: [0.212, 0.76, 0.12],
  mug: [0.126, 0.108, 0.092],
  tug: [1.43, 1.64, 3.0465],
  condensate: [0.911, 0.705, 1.321],
  desk: [3.48, 0.7925, 1.03],
  hosefeed: [1.72, 0.22, 0.20831],
  kiosk: [4.8, 3.15, 0.1],
  pinboard: [1.72, 0.92, 0.065],
  chargebench: [2.1, 0.91872, 0.77952],
  ceilingvent: [0.605, 0.082, 0.605],
  junctionbox: [1.08, 0.79, 0.14],
  beacon: [0.42, 2, 0.42],
  shredder: [0.43, 0.68, 0.39],
  upperclamp: [0.104, 0.407, 0.232],
  speaker: [1.86, 0.36, 0.2],
  archivebox: [0.91, 0.325, 0.44],
  flipclock: [2.4, 3.61, 0.34],
  hoist: [2, 1.17, 0.372],
  coatrack: [1.04, 1.08, 0.165],
  lockers: [3.8, 2.19, 0.09],
  pumpsign: [1.66, 0.24, 0.036],
  tasklamp: [0.4261, 0.51996, 0.2541],
  suitcase: [0.275, 0.23431, 0.43911],
  ladder: [0.88, 2.93, 1.05],
  timeclock: [0.59, 0.66, 0.16],
  airstairs: [2, 3.68, 5.4],
  cablereel: [0.4, 0.44, 0.3],
  cooler: [0.45, 1.435, 0.48],
  gatemic: [0.16, 0.37, 0.22],
  bellows: [0.33, 0.33, 0.48],
  phone: [0.22, 0.11, 0.235],
  trailer: [1.44, 1.2, 3.66],
  grille: [1.1, 0.5, 0.09],
  pipesleeve: [0.79, 0.38, 0.064],
}
assert.deepEqual(Object.keys(manifest.models).sort(), Object.keys(expected).sort())
const light = {
  panel: 'PanelLight', cage: 'CageLight', exit: 'ExitLight', copier: 'CopierStatus',
  workstation: 'StationLED', tower: 'TowerLight', lightstrip: 'StripDiffuser', beacon: 'BeaconLens',
}
const contacts = new Set([
  'beacon', 'shredder', 'upperclamp', 'speaker', 'archivebox', 'flipclock', 'hoist',
  'chargebench', 'ceilingvent', 'junctionbox', 'coatrack', 'lockers', 'pumpsign',
  'tasklamp', 'suitcase', 'ladder', 'timeclock', 'airstairs', 'cablereel', 'cooler', 'gatemic', 'bellows',
  'kiosk', 'pinboard', 'pipesleeve', 'phone', 'trailer', 'grille',
  'exit', 'copier', 'desk', 'hosefeed', 'workstation', 'departure', 'pump', 'vent', 'plant', 'plant_b', 'counter', 'crate',
  'cabinet', 'controller', 'tower', 'pedestal', 'cart', 'drain', 'tray', 'shaft',
  'partition', 'gateplate', 'traverse', 'sidedoor', 'pillar', 'hosereel',
  'wallclock', 'sizer', 'pipeclamp', 'notepad', 'lightstrip', 'cornerguard', 'mug', 'tug', 'condensate',
])
const requiredAnchors = {
  beacon: ['floor', 'apron', 'lens', 'cap'],
  shredder: ['floor', 'window', 'control', 'feed', 'frontL', 'frontR', 'rearL', 'rearR'],
  upperclamp: ['wall', 'large', 'small', 'top', 'bottom'],
  speaker: ['wall', 'grille', 'hatch', 'vent'],
  archivebox: ['base', 'leftGrip', 'rightGrip', 'leftLabel', 'rightLabel'],
  flipclock: ['ceiling', 'mountL', 'mountR', 'front', 'back'],
  hoist: ['ceiling', 'mountL', 'mountR', 'trolley', 'chain', 'hook', 'badge'],
  coatrack: ['wall', 'rail', 'hook1', 'hook2', 'hook3', 'hook4', 'scarf', 'hem'],
  lockers: ['wall', 'fascia', 'display', 'keypad'],
  pumpsign: ['wall', 'mountL', 'mountR', 'print'],
  tasklamp: ['tabletop', 'base', 'elbow', 'head', 'shade', 'bulb'],
  suitcase: ['base', 'handle', 'zipper', 'tag', 'wheelL', 'wheelR'],
  ladder: ['wall', 'ceiling', 'mountL', 'mountR', 'guard', 'lock'],
  timeclock: ['wall', 'dial', 'slot', 'lever', 'rack', 'card1', 'card2'],
  airstairs: ['floor', 'frontL', 'frontR', 'rearL', 'rearR', 'footFL', 'footFR', 'footRL', 'footRR', 'platform', 'handrail'],
  cooler: ['floor', 'bottle', 'waterline', 'tapL', 'tapR', 'tray', 'frontL', 'frontR', 'rearL', 'rearR'],
  gatemic: ['base', 'capsule', 'button', 'neck'],
  bellows: ['axis', 'inlet', 'outlet', 'flangeA', 'flangeB', 'crest'],
  cablereel: ['base', 'footFL', 'footFR', 'footRL', 'footRR', 'handle', 'front', 'plug'],
  kiosk: ['wall', 'print', 'status', 'lock'],
  pinboard: ['wall', 'felt', 'left', 'right'],
  chargebench: ['floor', 'tray', 'socketL', 'socketR'],
  ceilingvent: ['ceiling', 'rim', 'vane', 'screen'],
  junctionbox: ['wall', 'left', 'right', 'glandL', 'glandR', 'warning', 'plate'],
  phone: ['tabletop', 'display', 'keypad', 'receiver', 'frontL', 'frontR', 'rearL', 'rearR'],
  trailer: ['floor', 'frontL', 'frontR', 'rearL', 'rearR', 'hitch'],
  grille: ['wall', 'left', 'right', 'blade'],
  pipesleeve: ['wall', 'left', 'right'],
  exit: ['threshold', 'light', 'left', 'right', 'revealL', 'revealR', 'status'],
  desk: ['floor', 'tabletop', 'left', 'right', 'frontL', 'frontR', 'rearL', 'rearR'],
  hosefeed: ['wall', 'left', 'right', 'inlet', 'clampL', 'clampR'],
  cabinet: ['floor', 'card1', 'card2', 'card3'],
  controller: ['wall', 'left', 'right', 'nameplate'],
  tower: ['floor', 'platform', 'cabin', 'light', 'doorBottom', 'doorTop'],
  pedestal: ['floor', 'lock', 'frontL', 'frontR', 'rearL', 'rearR'],
  cart: ['floor', 'handle', 'nose', 'front', 'rearL', 'rearR'],
  drain: ['floor', 'left', 'right'],
  tray: ['wall', 'left', 'right'],
  shaft: ['wall', 'first', 'last', 'light'],
  partition: ['floor', 'top', 'left', 'center', 'right'],
  gateplate: ['wall', 'mountL', 'mountR', 'print'],
  traverse: ['ceiling', 'pipe1', 'pipe2', 'pipe3', 'pipe4'],
  sidedoor: ['wall', 'top', 'handle', 'grille'],
  pillar: ['floor', 'ceiling', 'bumper', 'shaft', 'crown'],
  hosereel: ['wall', 'hub', 'inlet', 'nozzle'],
  wallclock: ['wall', 'dial', 'hour', 'minute'],
  sizer: ['floor', 'rearL', 'rearR', 'frontL', 'frontR', 'tray', 'rim', 'print'],
  pipeclamp: ['wall', 'pipe', 'boltTop', 'boltBottom'],
  notepad: ['tabletop', 'paper', 'tip', 'button'],
  lightstrip: ['light', 'left', 'right', 'mountL', 'mountR'],
  cornerguard: ['wall', 'face', 'left', 'right'],
  mug: ['tabletop', 'rim', 'inside', 'handle'],
  tug: ['floor', 'frontL', 'frontR', 'rearL', 'rearR', 'seat', 'hitch', 'nose'],
  condensate: ['inlet', 'mountA', 'mountB', 'dropA', 'dropB'],
}
const loader = new GLTFLoader()
function near(actual, target, label, tolerance = 0.00002) {
  assert.ok(actual.distanceTo(new Vector3(...target)) <= tolerance,
    `${label}: ${actual.toArray()} statt ${target}`)
}

// Project every printed vertex into the five regions of controllerPrint.ts.
// The atlas origin is at the top left because the runtime disables flipY.
function controllerPrint({ position, normal, uv }, { left, right, nameplate }) {
  const areas = [[nameplate, 0.72, 0.088, 512, 590, 1000, 120]]
  for (const [i, dial] of [left, right].entries()) {
    const u = 256 + i * 512
    areas.push([dial, 0.254, 0.254, u, 256, 480, 480])
    areas.push([[dial[0], 0.163, nameplate[2]], 0.205, 0.046, u, 709, 432, 98])
  }
  assert.equal(uv?.count, position.count)
  const seen = new Set()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const area = areas.find(([[a, b, c], w, h]) =>
      Math.abs(x - a) <= w / 2 + 1e-5 && Math.abs(y - b) <= h / 2 + 1e-5 && Math.abs(z - c) < 1e-5)
    assert.ok(area && normal.getZ(i) > 0.99, 'ControllerPrint · Druckfläche')
    seen.add(area)
    const [[a, b], w, h, u, v, pixelsX, pixelsY] = area
    assert.ok(Math.abs(uv.getX(i) * 1024 - u - (x - a) * pixelsX / w) < 0.01, 'ControllerPrint · U')
    assert.ok(Math.abs(uv.getY(i) * 768 - v + (y - b) * pixelsY / h) < 0.01, 'ControllerPrint · V')
  }
  assert.equal(seen.size, areas.length)
}

for (const [name, dimensions] of Object.entries(expected)) {
  const entry = manifest.models[name]
  const bytes = await readFile(new URL('public/' + entry.file, root))
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', name)
  assert.equal(bytes.readUInt32LE(4), 2, name)
  assert.equal(bytes.readUInt32LE(8), bytes.length, name)
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  )
  const bounds = new Box3().setFromObject(scene, true)
  near(bounds.min, entry.min, name)
  near(bounds.max, entry.max, name)
  near(bounds.getSize(new Vector3()), entry.dimensions, name)
  near(bounds.getSize(new Vector3()), dimensions, name, 0.002)
  for (const id of requiredAnchors[name] ?? []) {
    const anchor = entry.anchors[id]
    assert.ok(anchor && bounds.distanceToPoint(new Vector3(...anchor)) < 0.00002, name + '/' + id)
  }
  for (const [id, point] of Object.entries(entry.anchors)) {
    const empty = scene.getObjectByName('anchor_' + id)
    assert.ok(empty, name + '/' + id)
    near(empty.getWorldPosition(new Vector3()), point, name + '/' + id)
  }
  const slots = []
  let triangles = 0
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const { material, geometry } = mesh
    assert.ok(material.isMeshStandardMaterial, name)
    const { position, normal, uv, color } = geometry.attributes
    assert.ok(position.count > 2 && normal.count === position.count, name)
    assert.ok(normal.array.every(Number.isFinite) && position.array.every(Number.isFinite), name)
    if (['CoatrackAsh', 'CoatrackWool', 'LockerPrint', 'PumpSignEnamel', 'SuitcaseTrim',
      'LadderGuard', 'TimeclockPrint', 'CableReelFace', 'CoolerTrim'].includes(material.name)) {
      assert.equal(uv?.count, position.count, material.name + ' · UV')
      assert.ok(uv.array.every(Number.isFinite))
    }
    slots.push(material.name)
    triangles += (geometry.index?.count ?? position.count) / 3
    if (name === 'ladder') {
      // Only the overhead hatch can protrude beyond the wall clearance.
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i), z = position.getZ(i)
        if (y < 2.85 - 1e-5) assert.ok(z <= 0.18 + 1e-5, 'Leiter · Tiefe')
        if (y > 2.83) assert.ok(z >= 0.17 - 1e-5, 'Luke · Abstand zur Deckenleiste')
      }
    }
    if (name === 'suitcase' && material.name === 'SuitcaseShell') {
      // The bottom face rests on the inclined plane of the cart crossbars.
      const heights = Array.from({ length: position.count }, (_, i) => position.getY(i) + 0.145 * position.getZ(i))
      assert.ok(Math.abs(Math.min(...heights)) < 1e-5, 'Koffer · Auflage')
      assert.ok(heights.filter((h) => Math.abs(h) < 1e-5).length >= 4, 'Koffer · Standfläche')
    }
    if (name === 'pillar') {
      // Only the flared capital is wider than the floor footprint.
      const radius = entry.collision[0].size[0] / 2
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) < 3.8)
          assert.ok(Math.hypot(position.getX(i), position.getZ(i)) <= radius + 1e-5, 'pillar · Schaftradius')
      }
    }
    if (name === 'sidedoor') {
      // The room's skirting runs 16 mm proud of the wall below 140 mm.
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) < 0.14 - 1e-5)
          assert.ok(position.getZ(i) >= 0.016 - 1e-5, 'sidedoor · Sockelleiste')
      }
    }
    if (material.name === 'PlantPot') {
      const radius = entry.collision[0].size[0] / 2
      for (let i = 0; i < position.count; i++) {
        assert.ok(Math.hypot(position.getX(i), position.getZ(i)) <= radius + 1e-5, name + ' · Topfradius')
      }
    }
    if (material.name === 'CounterGlass') {
      // Separate the staff LCD from the air slots on the rear of the monitor.
      const screen = new Box3()
      const [x, y, z] = entry.anchors.screen
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) > 1.1 && position.getZ(i) < z + 0.03)
          screen.expandByPoint(new Vector3().fromBufferAttribute(position, i))
      }
      near(screen.getCenter(new Vector3()), [x, y, z + 0.003], 'Schaltermonitor')
      near(screen.getSize(new Vector3()), [0.5, 0.285, 0.006], 'Schaltermonitor')
    }
    if (material.name === light[name]) {
      assert.ok(material.emissive.getHex() && material.emissiveIntensity > 0, material.name)
    }
    if (material.name === 'TowerLight') {
      const { r, g, b } = material.emissive
      assert.ok(r > 5 * Math.max(g, b), 'Hindernisfeuer muss rot leuchten')
      near(new Box3().setFromObject(mesh, true).getCenter(new Vector3()), entry.anchors.light, 'TowerLight')
    } else if (material.name === 'ControllerPrint') {
      controllerPrint(geometry.attributes, entry.anchors)
    } else if (['GateDisplay', 'CopierDisplay', 'DepartureDisplay'].includes(material.name)) {
      const lcd = material.name === 'CopierDisplay'
      const center = new Vector3(...entry.anchors.display)
      assert.equal(uv.count, 4)
      for (let i = 0; i < uv.count; i++) {
        const p = new Vector3().fromBufferAttribute(position, i).sub(center)
        assert.equal(uv.getX(i), p.x > 0 ? 1 : 0)
        assert.equal(uv.getY(i), p.y > 0 ? 0 : 1)
        assert.ok(normal.getZ(i) > (lcd ? 0.8 : 0.99))
        if (name === 'departure') {
          assert.ok(Math.abs(Math.abs(p.x) - 1.48) < 0.00001)
          assert.ok(Math.abs(Math.abs(p.y) - 0.84) < 0.00001)
          assert.ok(Math.abs(p.z) < 0.00001)
        }
        if (lcd) {
          assert.ok(normal.getY(i) > 0.56)
          assert.ok(Math.abs(Math.abs(p.x) - 0.112) < 0.00001)
          assert.ok(Math.abs(Math.hypot(p.y, p.z) - 0.063) < 0.00001)
        }
      }
    } else if (contacts.has(name) && !['StationGlass', 'StationLED', 'StripDiffuser'].includes(material.name)) {
      assert.equal(color?.count, position.count, material.name + ' · Kontaktabschattung')
      assert.ok(color.array.every(Number.isFinite))
    }
  })
  assert.ok(slots.length >= (['ceilingvent', 'beacon', 'speaker', 'pumpsign', 'bellows'].includes(name) ? 2 : 3))
  assert.deepEqual(slots.sort(), entry.materials)
  if (name in light) assert.ok(slots.includes(light[name]))
  if (name === 'sign') assert.ok(slots.includes('GateDisplay'))
  if (name === 'departure') assert.ok(slots.includes('DepartureDisplay'))
  if (name === 'workstation') assert.ok(slots.includes('StationGlass'))
  if (name === 'plant' || name === 'plant_b') {
    for (const slot of ['PlantLeaf', 'PlantPot', 'PlantSoil', 'PlantShoot', 'PlantVein']) assert.ok(slots.includes(slot))
  }
  if (name === 'controller') assert.ok(slots.includes('ControllerPrint'))
  if (name === 'archivebox' || name === 'flipclock' || name === 'hoist') {
    assert.deepEqual(entry.collision, [])
    const budget = { archivebox: 1500, flipclock: 2800, hoist: 5000 }
    assert.ok(triangles <= budget[name], name + ' · Dreiecksbudget')
    assert.equal(slots.length, 3)
    const { anchors } = entry
    near(new Vector3(...anchors[name === 'archivebox' ? 'base' : 'ceiling']), [0, 0, 0], name)
    if (name === 'archivebox') {
      assert.deepEqual(slots, ['ArchiveBlue', 'ArchiveKraft', 'ArchivePrint'])
      for (const side of ['left', 'right']) {
        const grip = anchors[side + 'Grip'], label = anchors[side + 'Label']
        assert.ok(grip[1] > label[1] && label[2] > grip[2] && label[2] > 0)
      }
    } else {
      assert.ok(Math.abs(bounds.max.y) < 0.00001)
      const dx = name === 'hoist' ? 0.78 : 0.86
      near(new Vector3(...anchors.mountL), [-dx, 0, 0], name)
      near(new Vector3(...anchors.mountR), [dx, 0, 0], name)
      if (name === 'flipclock') {
        near(new Vector3(...anchors.front), [0, -3.13, 0.17], name)
        near(new Vector3(...anchors.back), [0, -3.13, -0.17], name)
      } else {
        assert.deepEqual(slots, ['HoistCoat', 'HoistIron', 'HoistSteel'])
        assert.ok(Math.abs(anchors.hook[1] - bounds.min.y) < 0.00001)
        assert.ok(anchors.trolley[0] === -0.44 && anchors.chain[0] === anchors.trolley[0])
      }
    }
  }
  if (name === 'cooler' || name === 'gatemic' || name === 'bellows') {
    const { anchors } = entry
    assert.ok(triangles <= { cooler: 3600, gatemic: 1100, bellows: 1500 }[name], name + ' · Dreiecksbudget')
    near(new Vector3(...(anchors.floor ?? anchors.base ?? anchors.axis)), [0, 0, 0], name)
    if (name === 'cooler') {
      assert.deepEqual(slots, ['CoolerBottle', 'CoolerIvory', 'CoolerTrim'])
      assert.deepEqual(entry.collision, [{ type: 'box', center: [0, 0.7175, 0], size: dimensions }])
      assert.ok(anchors.tray[1] < anchors.tapL[1] && anchors.tapL[1] === anchors.tapR[1])
      assert.ok(anchors.tapL[1] < anchors.waterline[1] && anchors.waterline[1] < anchors.bottle[1])
      for (const id of ['frontL', 'frontR', 'rearL', 'rearR']) {
        const [x, y, z] = anchors[id]
        const ray = new Raycaster(new Vector3(x, -0.1, z), new Vector3(0, 1, 0))
        const [hit] = ray.intersectObject(scene, true)
        assert.ok(y === 0 && hit && Math.abs(hit.point.y) < 1e-5, name + '/' + id)
      }
    } else if (name === 'gatemic') {
      assert.deepEqual(slots, ['GateMicBody', 'GateMicGrille', 'GateMicSteel'])
      assert.deepEqual(entry.collision, [])
      assert.ok(anchors.capsule[2] < anchors.button[2] && anchors.button[2] < anchors.neck[2])
      assert.ok(anchors.capsule[1] > anchors.neck[1] && anchors.neck[1] > anchors.button[1])
    } else {
      assert.deepEqual(slots, ['BellowsIron', 'BellowsSteel'])
      assert.deepEqual(entry.collision, [])
      near(new Vector3(...anchors.inlet), [0, 0, -0.24], 'Einlauf')
      near(new Vector3(...anchors.outlet), [0, 0, 0.24], 'Auslauf')
      // A 250 mm supply pipe must pass through both flanges and all six folds.
      for (let n = 0; n < 24; n++) {
        const a = n * Math.PI / 12
        const origin = new Vector3(0.1249 * Math.sin(a), 0.1249 * Math.cos(a), -0.3)
        const ray = new Raycaster(origin, new Vector3(0, 0, 1))
        assert.equal(ray.intersectObject(scene, true).length, 0, 'Rohrdurchlass')
      }
    }
  }
  if (name === 'timeclock' || name === 'airstairs' || name === 'cablereel') {
    const { anchors } = entry
    assert.deepEqual(entry.collision, [])
    assert.ok(triangles <= { timeclock: 2000, airstairs: 5500, cablereel: 2200 }[name], name + ' · Dreiecksbudget')
    near(new Vector3(...(anchors.wall ?? anchors.floor ?? anchors.base)), [0, 0, 0], name)
    if (name === 'timeclock') {
      assert.deepEqual(slots, ['TimeclockCase', 'TimeclockPrint', 'TimeclockSteel'])
      assert.ok(Math.abs(bounds.min.z) < 1e-5)
      // The visible halves of both cards must clear the lips of the steel pockets.
      for (const id of ['dial', 'card1', 'card2']) {
        const [x, y, z] = anchors[id]
        const ray = new Raycaster(new Vector3(x, id === 'dial' ? y - 0.05 : y, 1), new Vector3(0, 0, -1))
        const [hit] = ray.intersectObject(scene, true)
        assert.equal(hit?.object.material.name, 'TimeclockPrint', name + '/' + id)
        assert.ok(Math.abs(hit.point.z - z) < 0.0001)
      }
    } else {
      const contacts = ['footFL', 'footFR', 'footRL', 'footRR']
      if (name === 'airstairs') {
        assert.deepEqual(slots, ['StairsAlloy', 'StairsPaint', 'StairsRail', 'StairsRubber'])
        contacts.push('frontL', 'frontR', 'rearL', 'rearR')
        assert.ok(anchors.handrail[1] > anchors.platform[1])
      } else {
        assert.deepEqual(slots, ['CableReelFace', 'CableReelFrame', 'CableReelLead'])
        assert.ok(anchors.handle[1] > anchors.front[1])
      }
      for (const id of contacts) {
        const [x, y, z] = anchors[id]
        assert.equal(y, 0)
        const ray = new Raycaster(new Vector3(x, -0.05, z), new Vector3(0, 1, 0))
        const [hit] = ray.intersectObject(scene, true)
        assert.ok(hit && Math.abs(hit.point.y) < 1e-5, name + '/' + id + ' · Bodenkontakt')
      }
    }
  }
  if (name === 'tasklamp' || name === 'suitcase' || name === 'ladder') {
    assert.deepEqual(entry.collision, [])
    assert.ok(triangles <= { tasklamp: 2300, suitcase: 3200, ladder: 2500 }[name], name + ' · Dreiecksbudget')
    const { anchors } = entry
    near(new Vector3(...(anchors.tabletop ?? anchors.base ?? anchors.wall)), [0, 0, 0], name)
    if (name === 'tasklamp') {
      assert.deepEqual(slots, ['TasklampEnamel', 'TasklampIvory', 'TasklampSteel'])
      assert.ok(anchors.elbow[1] > anchors.base[1] && anchors.head[1] > anchors.elbow[1])
    } else if (name === 'suitcase') {
      assert.deepEqual(slots, ['SuitcaseRubber', 'SuitcaseShell', 'SuitcaseTrim'])
      assert.equal(anchors.wheelL[1], anchors.wheelR[1])
    } else {
      assert.deepEqual(slots, ['LadderGuard', 'LadderIron', 'LadderZinc'])
      near(new Vector3(...anchors.ceiling), [0, bounds.max.y, 0.61], name)
      assert.equal(anchors.mountL[2], 0)
      assert.equal(anchors.mountR[2], 0)
    }
  }
  if (name === 'coatrack' || name === 'lockers' || name === 'pumpsign') {
    assert.deepEqual(entry.collision, [])
    near(new Vector3(...entry.anchors.wall), [0, 0, 0], name)
    assert.ok(Math.abs(bounds.min.z) < 0.00001)
    assert.ok(triangles <= { coatrack: 2600, lockers: 3200, pumpsign: 650 }[name], name + ' · Dreiecksbudget')
    if (name === 'coatrack') {
      assert.deepEqual(slots, ['CoatrackAsh', 'CoatrackSteel', 'CoatrackWool'])
      assert.equal(entry.anchors.hook3[0], entry.anchors.scarf[0])
      assert.ok(entry.anchors.hem[1] < entry.anchors.rail[1])
    } else {
      const bank = name === 'lockers'
      assert.deepEqual(slots, bank ? ['LockerAlloy', 'LockerFrame', 'LockerPrint'] : ['PumpSignEnamel', 'PumpSignSteel'])
      // The textured surfaces must be visible in front of the metal backing.
      for (const id of bank ? ['fascia', 'display'] : ['print']) {
        const [x, y, z] = entry.anchors[id]
        const ray = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
        const [hit] = ray.intersectObject(scene, true)
        assert.equal(hit?.object.material.name, bank ? 'LockerPrint' : 'PumpSignEnamel', name + '/' + id)
        assert.ok(Math.abs(hit.point.z - z) < 0.0001)
      }
      if (bank) {
        // The keypad anchor is on the backing plate between the two middle rows.
        // Test the printed tops of the twelve individual keys instead.
        const [x, y] = entry.anchors.keypad
        for (const row of [-1.5, -0.5, 0.5, 1.5]) for (const column of [-1, 0, 1]) {
          const ray = new Raycaster(new Vector3(x + column * 0.067, y + row * 0.055, 1), new Vector3(0, 0, -1))
          assert.equal(ray.intersectObject(scene, true)[0]?.object.material.name, 'LockerPrint')
        }
      }
    }
  }
  if (name === 'speaker') {
    assert.deepEqual(entry.collision, [])
    assert.deepEqual(slots, ['SpeakerFrame', 'SpeakerGrille'])
    near(new Vector3(...entry.anchors.wall), [0, 0, 0], 'Lautsprecher / Wandanker')
    assert.ok(Math.abs(bounds.min.z) < 0.00001)
    for (const key of requiredAnchors.speaker) {
      const [x, y] = entry.anchors[key]
      const front = key === 'wall' ? -1 : 1
      const [hit] = new Raycaster(new Vector3(x, y, front), new Vector3(0, 0, -front)).intersectObject(scene)
      assert.equal(hit?.object.material.name, ['wall', 'grille'].includes(key) ? 'SpeakerGrille' : 'SpeakerFrame', key)
      near(hit.point, entry.anchors[key], 'Lautsprecher / ' + key)
    }
  }
  if (name === 'beacon') {
    assert.deepEqual(entry.collision, [])
    assert.equal(slots.length, 2)
    const [, y] = entry.anchors.lens
    const [hit] = new Raycaster(new Vector3(-1, y, 0), new Vector3(1, 0, 0)).intersectObject(scene)
    assert.equal(hit?.object.material.name, 'BeaconLens')
    near(hit.point, [-0.125, y, 0], 'Freier Blick auf die Markierungsleuchte')
  }
  if (name === 'shredder') {
    const [box] = entry.collision
    near(bounds.getCenter(new Vector3()), box.center, 'Aktenvernichter / Kollisionsmitte')
    near(bounds.getSize(new Vector3()), box.size, 'Aktenvernichter / Gehäuse')
    for (const id of requiredAnchors.shredder.slice(1)) {
      const axis = id === 'window' ? new Vector3(0, 0, 1) : new Vector3(0, id === 'feed' || id === 'control' ? 1 : -1, 0)
      const origin = new Vector3(...entry.anchors[id]).addScaledVector(axis, 0.2)
      const [hit] = new Raycaster(origin, axis.negate()).intersectObject(scene)
      assert.equal(hit?.object.material.name, id === 'control' || id === 'window' ? 'ShredderPrint' : 'ShredderCarbon')
      near(hit.point, entry.anchors[id], 'Aktenvernichter / ' + id)
    }
  }
  if (name === 'upperclamp') {
    assert.deepEqual(entry.collision, [])
    assert.ok(Math.abs(bounds.min.z) < 1e-5)
    // Sample the centre of every flat on both polygonal pipe profiles.
    for (const [id, radius, sides] of [['large', 0.087, 12], ['small', 0.052, 8]]) {
      const origin = new Vector3(...entry.anchors[id])
      for (let i = 0; i < sides; i++) {
        const theta = (i + 0.5) * 2 * Math.PI / sides
        const [hit] = new Raycaster(origin, new Vector3(0, Math.sin(theta), Math.cos(theta))).intersectObject(scene)
        assert.equal(hit?.object.material.name, 'UpperGrip')
        assert.ok(Math.abs(hit.distance - radius * Math.cos(Math.PI / sides)) < 1e-5, 'Rohrkontakt / ' + id)
      }
    }
  }
  if (name === 'chargebench') {
    const bench = manifest.models.bench
    assert.deepEqual(entry.collision, bench.collision)
    assert.deepEqual(entry.anchors.floor, bench.anchors.floor)
    assert.deepEqual(entry.materials, bench.materials)
    near(bounds.min, bench.min, 'Bankunterseite')
    near(bounds.max, bench.max, 'Bankoberseite')
    // Both receptacles are recessed in the slanted console, between the seats.
    for (const id of ['socketL', 'socketR']) {
      const normal = new Vector3(0, 0.6, 0.8)
      const origin = new Vector3(...entry.anchors[id]).addScaledVector(normal, 0.1)
      const [hit] = new Raycaster(origin, normal.negate()).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'BenchRail')
      assert.ok(Math.abs(hit.distance - 0.116) < 0.00002, 'Tiefe der Ladebuchse')
    }
    const [x, , z] = entry.anchors.tray
    const [mat] = new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(scene)
    near(mat.point, entry.anchors.tray, 'Ablage')
  }
  if (name === 'ceilingvent') {
    assert.deepEqual(entry.collision, [])
    assert.equal(slots.length, 2)
    assert.ok(Math.abs(bounds.max.y) < 0.00001)
    for (const id of ['rim', 'vane', 'screen']) {
      const [x, , z] = entry.anchors[id]
      const [hit] = new Raycaster(new Vector3(x, -1, z), new Vector3(0, 1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, id === 'screen' ? 'ReturnPlenum' : 'ReturnEnamel')
      near(hit.point, entry.anchors[id], 'Abluft / ' + id)
    }
  }
  if (['kiosk', 'pinboard', 'pipesleeve', 'grille', 'junctionbox'].includes(name)) {
    assert.deepEqual(entry.collision, [])
    near(new Vector3(...entry.anchors.wall), [0,0,0], name + ' · Wandanker')
    assert.ok(Math.abs(bounds.min.z) < 0.00001, name + ' · Wandkontakt')
    const front = (x, y) => new Raycaster(new Vector3(x,y,0.2),new Vector3(0,0,-1)).intersectObject(scene)[0]
    if (name === 'junctionbox') {
      // Probe the two seals from behind to detect a gap at the wall plane.
      for (const id of ['left', 'right']) {
        const [x, y, z] = entry.anchors[id]
        assert.equal(z, 0)
        const [seal] = new Raycaster(new Vector3(x, y + 0.03, -0.1), new Vector3(0, 0, 1)).intersectObject(scene)
        assert.equal(seal?.object.material.name, 'JunctionSeal')
        assert.ok(Math.abs(seal.point.z) < 0.00001)
      }
      for (const id of ['warning', 'plate']) {
        const [x, y] = entry.anchors[id]
        const hit = front(x, y)
        assert.equal(hit?.object.material.name, 'JunctionPrint')
        assert.ok(hit.uv.toArray().every(v => v >= 0 && v <= 1))
        near(hit.point, entry.anchors[id], 'Wandkasten / ' + id)
      }
    } else if (name === 'grille') {
      // The vanes project in front of a recessed back. Check both ends of each gap.
      for (const x of [-0.36, 0.36]) {
        for (let i = 0; i < 10; i++) {
          const y = 0.1755 - i * 0.039
          const blade = front(x, y)
          assert.equal(blade?.object.material.name, 'GrilleBlade')
          assert.ok(Math.abs(blade.face.normal.y) > 0.25 && blade.face.normal.z > 0.25)
          assert.equal(front(x, y - 0.018)?.object.material.name, 'GrilleBack')
        }
      }
    } else if (name === 'pipesleeve') {
      // The bores must stay open. Each rubber lip grips the 250 mm pipe.
      for (const [j,key] of ['left','right'].entries()) {
        const [x,y,z] = entry.anchors[key]
        near(new Vector3(x,y,z), [j ? .185 : -.185,0,0], 'Rohrachse')
        assert.equal(front(x,y), undefined)
        for (let n=0; n<36; n++) {
          const a = (n+0.5)*Math.PI/18
          const at = r => front(x+r*Math.cos(a),y+r*Math.sin(a))
          assert.equal(at(.119), undefined, 'Freier Rohrdurchlass')
          assert.equal(at(.127)?.object.material.name, 'SleeveGrip', 'Durchgehende Dichtlippe')
        }
      }
    } else {
      for (const key of name === 'kiosk' ? ['print', 'status'] : ['left', 'right']) {
        const [x,y] = entry.anchors[key]
        const hit = front(x,y)
        assert.equal(hit?.object.material.name, name === 'kiosk' ? 'KioskPrint' : 'PinboardPaper')
        assert.ok(hit.uv && hit.uv.toArray().every(v => v >= 0 && v <= 1), name + ' · Druckfläche')
      }
    }
  }
  if (['pedestal', 'drain', 'controller', 'tower', 'partition', 'gateplate', 'traverse', 'sidedoor', 'hosereel', 'wallclock', 'pipeclamp', 'cornerguard', 'notepad', 'lightstrip',
    'mug', 'tug', 'condensate'].includes(name))
    assert.deepEqual(entry.collision, [])
  if (name === 'exit') {
    const { threshold, light, status, revealL, revealR, left, right } = entry.anchors
    near(new Vector3(...threshold), [0,0,0], 'Portalebene')
    near(bounds.min, [-1.4,0,-.25], 'Portalrückseite')
    near(bounds.max, [1.4,2.74,.15], 'Portalvorderkante')
    function cast(x,y,z,dx,dy,dz) {
      const [hit] = new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz)).intersectObject(scene)
      assert.ok(hit, 'Portal · Kontakt fehlt')
      return hit
    }
    // Measure both sides with horizontal rays at crouch, eye and head
    // heights. The nearest point in the actual frame matches the collider.
    for (const [i, side] of [-1,1].entries()) {
      const { center, size } = entry.collision[i]
      assert.ok(Math.abs(Math.abs(center[0])-size[0]/2-1.21) < 1e-6)
      near(cast(0,1.21,0,side,0,0).point, side < 0 ? revealL : revealR, 'Laibung')
      near(cast(side*1.305,-.1,0,0,1,0).point, side < 0 ? left : right, 'Standfläche')
      for (const y of [.15,1.02,1.2,1.62,1.8,2.2])
        assert.ok(Math.abs(cast(0,y,0,side,0,0).distance-1.21) < .00002, 'Lichte Öffnung')
    }
    for (const x of [-.56,0,.56]) for (const y of [-.08,0,.08]) {
      const hit = cast(x,status[1]+y,1,0,0,-1)
      assert.equal(hit.object.material.name, 'ExitSeal')
      near(hit.point, [x,status[1]+y,status[2]], 'Beschriftungsfeld')
    }
    // All slats clear both the trigger and the wide-FOV near plane.
    near(cast(0,light[1],0,0,0,-1).point, light, 'Lichtanker')
    for (let i=-7; i<=7; i++) {
      const x = .154*i
      for (const y of [.2,1.02,1.62,2.2]) {
        const hit = cast(x,y,.5,0,0,-1)
        assert.equal(hit.object.material.name,'ExitLight')
        assert.ok(hit.point.z < -.175)
        assert.equal(cast(x,y,-.4,0,0,1).object.material.name, 'ExitSeal')
        assert.notEqual(cast(x+.077,y,.5,0,0,-1).object.material.name, 'ExitLight')
      }
    }
  }
  if (name === 'hosefeed') {
    // Sample all twelve flats at each of the three connection points.
    for (const id of ['inlet','clampL','clampR']) {
      const axis = new Vector3(...entry.anchors[id])
      for (let j = 0; j < 12; j++) {
        const a = (j + .5) * Math.PI / 6
        const dir = new Vector3(0, Math.sin(a), Math.cos(a))
        const ray = new Raycaster(axis.clone().addScaledVector(dir,.1), dir.negate())
        const [hit] = ray.intersectObject(scene)
        assert.ok(hit && Math.abs(hit.point.distanceTo(axis) - .069*Math.cos(Math.PI/12)) < 1e-5,
          'Anschluss der Schlauchhaspel / ' + id)
      }
    }
    assert.ok(Math.abs(bounds.min.z)<1e-5 && bounds.max.z<.3)
  }
  if (name === 'desk') {
    for (const id of ['left', 'right', 'tabletop']) {
      const [x, y, z] = entry.anchors[id]
      const [hit] = new Raycaster(new Vector3(x, y + 0.1, z), new Vector3(0, -1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'DeskLaminate')
      near(hit.point, [x, y, z], 'Tischplatte')
    }
    for (const id of ['frontL', 'frontR', 'rearL', 'rearR']) {
      const [x, y, z] = entry.anchors[id]
      const [hit] = new Raycaster(new Vector3(x, y - 0.1, z), new Vector3(0, 1, 0)).intersectObject(scene)
      near(hit.point, [x, y, z], 'Bodenkontakt Tischfuß')
    }
  }
  if (name === 'pedestal' || name === 'cart' || name === 'sizer') {
    // The small floor shadows are positioned from these GLB anchors.
    const feet = requiredAnchors[name].filter((id) => /^(front|rear)/.test(id))
    const grounded = new Set()
    scene.traverse((mesh) => {
      if (!mesh.isMesh) return
      const position = mesh.geometry.attributes.position
      for (let i = 0; i < position.count; i++) {
        const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        if (p.y > 0.0001) continue
        const foot = feet.find((id) => p.distanceTo(new Vector3(...entry.anchors[id])) < 0.04)
        assert.ok(foot, name + ' · unerwarteter Bodenkontakt')
        grounded.add(foot)
      }
    })
    assert.equal(grounded.size, feet.length, name + ' · fehlender Bodenkontakt')
    if (name !== 'sizer') {
      const front = name === 'cart' ? entry.anchors.nose : entry.anchors.lock
      assert.ok(front[2] >= bounds.max.z - 0.002)
    }
  }
  if (name === 'sizer') {
    // Measure the usable opening between the rails, including the corners
    // of a bag descending from above. Its base must reach the mat.
    const { tray, rim, print } = entry.anchors
    const center = new Vector3(...rim).addScaledVector(new Vector3(0, -1, 0), 0.019)
    for (const sign of [-1, 1]) {
      for (const [x, z] of [[sign * 0.275, 0], [0, sign * 0.115]]) {
        const [hit] = new Raycaster(center, new Vector3(x, 0, z).normalize()).intersectObject(scene)
        assert.equal(hit?.object.material.name, 'SizerGrip')
        assert.ok(Math.abs(hit.distance - Math.abs(x + z)) < 1e-5, 'sizer · lichte Weite')
      }
    }
    for (const x of [-0.274, 0, 0.274]) {
      for (const z of [-0.114, 0, 0.114]) {
        const origin = new Vector3(...rim).add(new Vector3(x, 0.1, z))
        const [hit] = new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(scene)
        assert.equal(hit?.object.material.name, 'SizerRubber')
        assert.ok(Math.abs(hit.point.y - tray[1]) < 1e-5 && Math.abs(hit.distance - 0.5) < 1e-5)
      }
    }
    const [sign] = new Raycaster(new Vector3(0, print[1], 0.5), new Vector3(0, 0, -1)).intersectObject(scene)
    near(sign.point, print, 'sizer · Schild')
  }
  if (name === 'tray' || name === 'shaft') {
    assert.deepEqual(entry.collision, [])
    assert.ok(Math.abs(bounds.min.z) < 1e-5, name + ' · Wandkontakt')
    const cast = (x, y) => new Raycaster(new Vector3(x, y, 0.5), new Vector3(0, 0, -1)).intersectObject(scene)[0]
    if (name === 'tray') {
      for (const id of ['left', 'right']) {
        const [x, y] = entry.anchors[id]
        const hit = cast(x, y)
        assert.equal(hit?.object.material.name, 'TrayInk')
        near(hit.point, entry.anchors[id], id)
        assert.equal(cast(x, 0.03)?.object.material.name, 'TrayPaper')
      }
    } else {
      // The centre rail separates two rows of 14 openings.
      for (let i = 0; i < 15; i++) {
        const x = entry.anchors.first[0] + i * 0.162
        for (const y of [-0.32, 0.32]) {
          for (const side of [-1, 1]) assert.equal(cast(x + side * 0.025, y)?.object.material.name, 'ShaftBar')
          if (i === 14) continue
          for (const dx of [0.028, 0.081, 0.134]) assert.equal(cast(x + dx, y), undefined)
        }
      }
    }
  }
  if (name === 'sidedoor') {
    const { handle, grille } = entry.anchors
    const cast = (x, y) => new Raycaster(new Vector3(x, y, 0.25), new Vector3(0, 0, -1)).intersectObject(scene)[0]
    const lever = cast(handle[0] + 0.08, handle[1])
    assert.equal(lever?.object.material.name, 'SideDoorSteel')
    assert.ok(lever.point.z > handle[2] + 0.06)
    // Both halves of the grille contain eight tilted blades in front of the plenum.
    for (const offset of [-0.12, 0.12]) {
      for (let i = 0; i < 8; i++) {
        const blade = cast(grille[0] + offset, grille[1] + (i - 3.5) * 0.019)
        assert.ok(blade && Math.abs(blade.face.normal.y) > 0.25 && blade.face.normal.z > 0.25)
      }
    }
  }
  if (name === 'pillar') {
    // The gasket, the painted shaft and the oval ceiling sleeve have different radii.
    for (const id of ['bumper', 'shaft', 'crown']) {
      const [x, y] = entry.anchors[id]
      const ray = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1))
      const [hit] = ray.intersectObject(scene)
      assert.ok(hit)
      near(hit.point, entry.anchors[id], 'pillar · ' + id)
    }
  }
  if (name === 'phone' || name === 'trailer') {
    assert.deepEqual(entry.collision, [])
    const up = new Vector3(0, 1, 0)
    for (const key of ['frontL', 'frontR', 'rearL', 'rearR']) {
      const [x, y, z] = entry.anchors[key]
      assert.equal(y, 0)
      const [hit] = new Raycaster(new Vector3(x, -0.1, z), up).intersectObject(scene)
      assert.equal(hit?.object.material.name, name === 'phone' ? 'PhoneSeal' : 'TrailerRubber')
      near(hit.point, entry.anchors[key], name + '/' + key)
    }
    if (name === 'trailer') {
      const [x, y, z] = entry.anchors.hitch
      assert.equal(y, manifest.models.tug.anchors.hitch[1])
      // A 66 mm pin must fit through the open eye of the drawbar.
      for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16
        const at = r => new Raycaster(new Vector3(x + r * Math.cos(a), 0, z + r * Math.sin(a)), up).intersectObject(scene)[0]
        assert.equal(at(0.033), undefined)
        assert.equal(at(0.047)?.object.material.name, 'TrailerAlloy')
      }
    } else {
      for (const id of ['display', 'keypad']) {
        const [x, , z] = entry.anchors[id]
        // The pad anchor lies between the two middle rows. Sample the 5 key.
        const origin = new Vector3(x, 0.2, id === 'keypad' ? z - 0.012 : z)
        const [hit] = new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(scene)
        assert.equal(hit?.object.material.name, 'PhonePrint')
        assert.ok(hit.uv.toArray().every(v => v >= 0 && v <= 1))
      }
    }
  }
  if (name === 'tug') {
    for (const key of ['frontL', 'frontR', 'rearL', 'rearR', 'seat']) {
      const dir = new Vector3(0, key === 'seat' ? -1 : 1, 0)
      const origin = new Vector3(...entry.anchors[key]).addScaledVector(dir, -1.8)
      const [hit] = new Raycaster(origin, dir).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'TugRubber')
      near(hit.point, entry.anchors[key], key)
    }
    const { nose, hitch } = entry.anchors
    assert.ok(nose[2] > 1.4 && hitch[2] < -1.4 && hitch[1] > 0)
  }
  if (name === 'condensate') {
    // The clips bear on both flanges, leaving the central slot in the rail open.
    const bytes = await readFile(new URL('public/' + manifest.models.traverse.file, root))
    const { scene: rail } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
    )
    rail.updateMatrixWorld()
    for (const key of ['mountA', 'mountB']) {
      const [x, y, z] = entry.anchors[key]
      for (const dz of [-0.03, 0.03]) {
        for (const [part, sign] of [[rail, 1], [scene, -1]]) {
          const start = new Vector3(x, y - sign * 0.03, z + dz)
          const [hit] = new Raycaster(start, new Vector3(0, sign, 0)).intersectObject(part)
          assert.ok(hit, key)
          near(hit.point, [x, y, z + dz], key)
        }
      }
    }
    for (const key of ['dropA', 'dropB']) {
      const [x, y, z] = entry.anchors[key]
      const below = (dx) => new Raycaster(new Vector3(x + dx, y - 0.1, z), new Vector3(0, 1, 0)).intersectObject(scene)[0]
      const rim = below(0.017)
      assert.equal(rim?.object.material.name, 'CondensateBrass')
      near(rim.point, [x + 0.017, y, z], key)
      assert.ok(below(0).point.y > y + 0.02, 'Offene Tülle')
    }
  }
  if (name === 'mug') {
    // The annular foot alone touches the desk. Both the vessel and handle are open.
    for (const x of [-0.032, 0.032]) {
      const [hit] = new Raycaster(new Vector3(x, -0.05, 0), new Vector3(0, 1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'MugFoot')
      near(hit.point, [x, 0, 0], 'Standring')
    }
    for (const key of ['inside', 'rim', 'handle']) {
      const dir = key === 'handle' ? new Vector3(-1, 0, 0) : new Vector3(0, -1, 0)
      const origin = new Vector3(...entry.anchors[key]).addScaledVector(dir, -0.2)
      const [hit] = new Raycaster(origin, dir).intersectObject(scene)
      assert.equal(hit?.object.material.name, key === 'rim' ? 'MugTrim' : 'MugGlaze')
      near(hit.point, entry.anchors[key], key)
    }
    const throughHandle = new Raycaster(new Vector3(0.057, 0.062, 0.1), new Vector3(0, 0, -1))
    assert.equal(throughHandle.intersectObject(scene).length, 0)
  }
  if (name === 'notepad') {
    const { tip, button, paper } = entry.anchors
    const a = new Vector3(...tip), b = new Vector3(...button)
    assert.ok(Math.abs(a.distanceTo(b) - 0.144) < 0.00001)
    const cast = (x, z, dy) => new Raycaster(new Vector3(x, -0.1 * dy, z), new Vector3(0, dy, 0)).intersectObject(scene)[0]
    for (const x of [-0.09, 0.09]) for (const z of [-0.13, 0.13]) {
      const hit = cast(x, z, 1)
      assert.equal(hit?.object.material.name, 'PadBoard')
      near(hit.point, [x, 0, z], 'Kartonrücken')
    }
    const page = cast(0, -0.08, -1)
    assert.equal(page?.object.material.name, 'PadPage')
    near(page.point, [0, paper[1], -0.08], 'Deckblatt')
    const center = a.lerp(b, 0.5)
    const pen = cast(center.x, center.z, -1)?.object
    assert.equal(pen?.material.name, 'PadPen')
    const pos = pen.geometry.attributes.position
    let bottom = Infinity
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > -0.1) bottom = Math.min(bottom, pos.getY(i))
    }
    assert.ok(Math.abs(bottom - paper[1]) < 0.00002, 'Kugelschreiber liegt auf dem Deckblatt')
  }
  if (name === 'lightstrip') {
    for (const key of ['mountL', 'mountR']) {
      const start = new Vector3(...entry.anchors[key])
      start.y += 0.1
      const [hit] = new Raycaster(start, new Vector3(0, -1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'StripClip')
      near(hit.point, entry.anchors[key], key)
    }
    for (const x of [-1.435, 0, 1.435]) {
      const [hit] = new Raycaster(new Vector3(x, -0.2, 0), new Vector3(0, 1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'StripDiffuser')
      near(hit.point, [x, 0, 0], 'Diffusor')
    }
  }
  if (name === 'cornerguard') {
    for (const [key, normal] of [['face', [0, 0, 1]], ['left', [-1, 0, 0]], ['right', [1, 0, 0]]]) {
      const out = new Vector3(...normal)
      const start = new Vector3(...entry.anchors[key]).addScaledVector(out, 0.1)
      const [hit] = new Raycaster(start, out.negate()).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'GuardPaint')
      near(hit.point, entry.anchors[key], key)
    }
  }
  if (name === 'wallclock') {
    // Test the actual front of each hand, away from the pin and hour indices.
    const { dial, hour, minute } = entry.anchors
    assert.ok(dial[2] < hour[2] && hour[2] < minute[2])
    for (const [x, y, z] of [hour, minute]) {
      const start = new Vector3(x * 0.85, y * 0.85, 0.08)
      const [hit] = new Raycaster(start, new Vector3(0, 0, -1)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'ClockInk')
      near(hit.point, [start.x, start.y, z], 'wallclock · Zeigervorderseite')
    }
  }
  if (name === 'hosereel' || name === 'pipeclamp') {
    // Both fasteners follow the twelve facets of the lower wall pipe.
    const clamp = name === 'pipeclamp'
    const [x, y, z] = clamp ? entry.anchors.pipe : entry.anchors.inlet
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      const cast = (r) => new Raycaster(
        new Vector3(x - 0.06, y + r * Math.cos(a), z + r * Math.sin(a)),
        new Vector3(1, 0, 0), 0, 0.12
      ).intersectObject(scene)[0]
      assert.equal(cast(clamp ? 0.0689 : 0.065), undefined, name + ' · freier Rohrquerschnitt ' + i)
      assert.equal(cast(clamp ? 0.071 : 0.076)?.object.material.name, clamp ? 'ClampGrip' : 'HoseSteel', name)
    }
  }
  if (name === 'partition') {
    // Trace upwards from inside the worktop. Each actual protective pad must meet its anchor.
    for (const id of ['left', 'center', 'right']) {
      const [x, y, z] = entry.anchors[id]
      const ray = new Raycaster(new Vector3(x, y - 0.02, z), new Vector3(0, 1, 0))
      const [hit] = ray.intersectObject(scene)
      assert.equal(hit?.object.material.name, 'PartitionGrip')
      near(hit.point, entry.anchors[id], 'partition · ' + id)
    }
  }
  if (name === 'gateplate') {
    // Sample the centre and the four corners of the printed panel, just inside the folded lip.
    for (const [x, y] of [[0, 0], [-0.83, -0.83], [-0.83, 0.83], [0.83, -0.83], [0.83, 0.83]]) {
      const ray = new Raycaster(new Vector3(x, y, 0.2), new Vector3(0, 0, -1))
      const [hit] = ray.intersectObject(scene)
      assert.equal(hit?.object.material.name, 'PlateEnamel')
      near(hit.point, [x, y, entry.anchors.print[2]], 'gateplate · Druckfläche')
    }
  }
  if (name === 'traverse') {
    // Each 25 cm pipe passes through a rubber seat. Probe the opening and seat separately.
    for (const id of ['pipe1', 'pipe2', 'pipe3', 'pipe4']) {
      const [x, y] = entry.anchors[id]
      const cast = (dx, dy) => new Raycaster(new Vector3(x + dx, y + dy, 0.2), new Vector3(0, 0, -1))
        .intersectObject(scene)[0]
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, u = Math.cos(a), v = Math.sin(a)
        assert.equal(cast(u * 0.12, v * 0.12), undefined, id + ' · Durchlass')
        assert.equal(cast(u * 0.127, v * 0.127)?.object.material.name, 'TraverseGrip', id + ' · Rohrlager')
      }
    }
  }
  if (name === 'drain') {
    assert.ok(bounds.max.y <= 0.0021 && bounds.min.y < -0.1)
    // All 26 slots open into the recessed sump, with solid bars in between.
    const cast = (x, z) => new Raycaster(new Vector3(x, 0.2, z), new Vector3(0, -1, 0)).intersectObject(scene)[0]
    for (let i = -6; i <= 6; i++) {
      for (const z of [-0.1075, 0.1075]) {
        const bottom = cast(i * 0.052, z)
        assert.equal(bottom?.object.material.name, 'DrainWell')
        assert.ok(bottom.point.y < -0.09)
        if (i < 6) assert.equal(cast((i + 0.5) * 0.052, z)?.object.material.name, 'DrainIron')
      }
    }
  }
  if (name === 'tower') {
    const [doorX, sill, doorZ] = entry.anchors.doorBottom
    // From the apron to the door, each tread rises by one fifth of the sill.
    for (let i = 0; i < 5; i++) {
      const start = new Vector3(doorX - 1.10 + (i - 3.5) * 0.31, 2, doorZ)
      const [hit] = new Raycaster(start, new Vector3(0, -1, 0)).intersectObject(scene)
      assert.equal(hit?.object.material.name, 'TowerShell')
      assert.ok(Math.abs(hit.point.y - (i + 1) * sill / 5) < 1e-5, 'tower · Stufenhöhe')
    }
    // Sample between the corner posts and the central mullions on all twelve panes.
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.25) * Math.PI / 6
      const radial = new Vector3(Math.cos(a), 0, Math.sin(a))
      const radius = (y) => {
        const ray = new Raycaster(radial.clone().multiplyScalar(7).setY(y), radial.clone().negate())
        const [hit] = ray.intersectObject(scene)
        assert.equal(hit?.object.material.name, 'TowerGlass')
        return 7 - hit.distance
      }
      assert.ok(radius(22.25) - radius(20.52) > 0.36, 'Neigung der Kanzelfenster')
    }
  }
  if (name === 'cabinet') {
    // The inserts must be visible through their steel surrounds.
    for (const key of ['card1', 'card2', 'card3']) {
      const [x, y, z] = entry.anchors[key]
      const ray = new Raycaster(new Vector3(x, y, z + 0.1), new Vector3(0, 0, -1))
      const [hit] = ray.intersectObject(scene)
      assert.equal(hit?.object.material.name, 'CabinetCard', key)
      near(hit.point, entry.anchors[key], key)
    }
  }
  if (name === 'crate' || name === 'counter' || name === 'cabinet' || name === 'cart' || name === 'sizer') {
    const [{ center, size }] = entry.collision
    near(bounds.getCenter(new Vector3()), center, name)
    near(bounds.getSize(new Vector3()), size, name)
  }
  if (contacts.has(name) && !['bellows', 'departure', 'controller', 'drain', 'tray', 'shaft', 'gateplate', 'traverse', 'hosereel', 'hosefeed', 'wallclock', 'pipeclamp', 'upperclamp', 'cornerguard', 'condensate', 'pinboard', 'kiosk', 'pipesleeve', 'grille', 'junctionbox', 'ceilingvent', 'speaker', 'flipclock', 'hoist', 'lockers', 'pumpsign', 'suitcase'].includes(name))
    assert.ok(Math.abs(bounds.min.y) < 0.00001)
  if (name === 'copier') {
    const [w, , d] = entry.collision[0].size
    assert.ok(bounds.min.x >= -w/2 && bounds.max.x <= w/2)
    assert.ok(bounds.min.z >= -d/2 && bounds.max.z <= d/2)
    assert.ok(Math.abs(bounds.min.y) < 0.00001)
    assert.ok(slots.includes('CopierDisplay'))
  }
  console.log(`${name}  ${entry.dimensions.join(' × ')} m  ${triangles} Dreiecke  ${slots.length} Materialien`)
}
