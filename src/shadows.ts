import * as T from 'three'
import { paint } from './textures'

const sizeInMetres = {
  gateplate: 2.16,
  junctionbox: 1.4,
  speaker: 2.4,
  archivebox: 1.12,
  timeclock: 0.9,
  cablereel: 0.46,
  cooler: 0.74,
  gatemic: 0.29,
  coatrack: 1.4,
  lockers: 4.2,
  beacon: 0.78,
  shredder: 0.72,
  cart: 1.4,
  sizer: 1.4,
  pillar: 1.08,
  tasklamp: 0.31,
  phone: 0.3,
  workstation: 1,
  pedestal: 1,
}

// One instanced contact mask per model, in the local floor or wall plane.
export function contactShadows(
  name: keyof typeof sizeInMetres,
  source: T.Group,
  items: { matrix: T.Matrix4 }[]
) {
  const size = sizeInMetres[name]
  const centreY = name === 'coatrack' ? 0.54 : name === 'timeclock' ? 0.33 : 0
  const map = paint(512, 512, (g) => {
    g.translate(256, 256)
    g.scale(512 / size, 512 / size)
    function shadow(x: number, z: number, w: number, d: number, blur: number, alpha: number) {
      g.fillStyle = 'rgba(0,0,0,' + alpha + ')'
      g.filter = 'blur(' + blur + 'px)'
      g.fillRect(x - w / 2, z - d / 2, w, d)
    }
    if (name === 'pillar' || name === 'beacon' || name === 'tasklamp') {
      // The terrazzo shader projects the long morning shadow. Keep the
      // contact soft and local to the circular foot, even in direct sun.
      const radius = name === 'tasklamp' ? 0.095 : name === 'beacon' ? 0.195 : 0.4
      const shade = g.createRadialGradient(0, 0, radius, 0, 0, size / 2)
      shade.addColorStop(0, 'rgba(0,0,0,0.64)')
      shade.addColorStop(0.25, 'rgba(0,0,0,0.25)')
      shade.addColorStop(0.58, 'rgba(0,0,0,0.07)')
      shade.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = shade
      g.fillRect(-size / 2, -size / 2, size, size)
      return
    }
    if (name === 'timeclock') {
      // The deep cast case and shallow rack leave separate marks on the wall.
      shadow(-0.145, centreY - 0.303, 0.294, 0.51, 10, 0.42)
      shadow(-0.145, centreY - 0.322, 0.291, 0.51, 3, 0.57)
      shadow(0.2035, 0.008, 0.182, 0.66, 5, 0.58)
      return
    }
    if (name === 'cooler') {
      shadow(0, -0.03, 0.435, 0.395, 20, 0.48)
      for (const id of ['frontL', 'frontR', 'rearL', 'rearR']) {
        const { x, z } = source.getObjectByName('anchor_' + id)!.getWorldPosition(new T.Vector3())
        shadow(x, z, 0.056, 0.056, 4, 0.69)
      }
      return
    }
    if (name === 'gatemic') {
      shadow(0, 0, 0.148, 0.196, 11, 0.44)
      shadow(0, 0, 0.142, 0.19, 3, 0.62)
      return
    }
    if (name === 'cablereel') {
      // Restrict contacts to the two narrow ridges under the rubber soles.
      for (const id of ['footFL', 'footFR', 'footRL', 'footRR']) {
        const { x, z } = source.getObjectByName('anchor_' + id)!.getWorldPosition(new T.Vector3())
        shadow(x, z, 0.052, 0.024, 4, 0.51)
        shadow(x, z, 0.042, 0.024, 1, 0.68)
      }
      return
    }
    if (name === 'coatrack') {
      // The wall anchor sits at hem height. The two tails end at different heights.
      shadow(0, centreY - 0.89, 1.038, 0.15, 10, 0.42)
      shadow(0, centreY - 0.912, 1.03, 0.14, 3, 0.54)
      shadow(0.045, centreY - 0.46, 0.125, 0.91, 13, 0.33)
      shadow(0.195, centreY - 0.57, 0.129, 0.71, 13, 0.31)
      return
    }
    if (name === 'lockers') {
      shadow(0, 0.024, 3.8, 2.19, 6, 0.36)
      shadow(0, 0.006, 3.79, 2.19, 2, 0.55)
      return
    }
    if (name === 'archivebox') {
      // The blue box is shallower and sits slightly behind the kraft box.
      for (const [x, z, w, d] of [[-0.24, 0, 0.428, 0.428], [0.24, -0.025, 0.408, 0.368]]) {
        shadow(x, z, w, d, 12, 0.31)
        shadow(x, z, w, d, 3, 0.65)
      }
      return
    }
    if (name === 'speaker') {
      // The shallow housing casts a narrow contact line and a soft shadow below.
      shadow(0, 0.06, 1.83, 0.35, 14, 0.39)
      shadow(0, 0.012, 1.82, 0.34, 4, 0.56)
      return
    }
    if (name === 'junctionbox') {
      shadow(0, 0.009, 0.399, 0.30, 11, 0.48)
      shadow(0, 0, 0.374, 0.277, 3, 0.66)
      for (const id of ['left', 'right']) {
        const { x, y } = source.getObjectByName('anchor_' + id)!.getWorldPosition(new T.Vector3())
        shadow(x, -y, 0.066, 0.066, 4, 0.6)
      }
      return
    }
    if (name === 'gateplate') {
      // A tight contact behind the rim and a softer falloff below the 7 cm housing.
      shadow(0, 0.034, 1.79, 1.8, 11, 0.45)
      shadow(0, 0.01, 1.8, 1.8, 3, 0.55)
      return
    }
    if (name === 'phone') {
      shadow(0.010, 0.003, 0.180, 0.185, 16, 0.43)
      shadow(0.010, 0, 0.170, 0.168, 4, 0.65)
      shadow(-0.101, 0.022, 0.013, 0.146, 6, 0.34)
      return
    }
    if (name === 'workstation') {
      shadow(0, -0.085, 0.63, 0.14, 33, 0.28)
      shadow(0, -0.15, 0.309, 0.207, 7, 0.75)
      shadow(-0.022, 0.258, 0.475, 0.17, 7, 0.63)
      shadow(0.278, 0.259, 0.075, 0.117, 6, 0.68)
      return
    }
    const cart = name === 'cart'
    if (cart) shadow(0, 0.02, 0.39, 0.77, 33, 0.16)
    else if (name === 'sizer') {
      shadow(0, 0.035, 0.66, 0.33, 36, 0.19)
      for (const x of [-0.355, 0.355]) shadow(x, 0, 0.06, 0.46, 13, 0.35)
    } else if (name === 'shredder') shadow(0, 0, 0.4, 0.34, 26, 0.43)
    else shadow(0, 0, 0.52, 0.66, 22, 0.5)
    for (const id of cart ? ['rearL', 'rearR', 'front'] : ['rearL', 'rearR', 'frontL', 'frontR']) {
      const anchor = source.getObjectByName('anchor_' + id)
      if (!anchor) continue
      const { x, z } = anchor.getWorldPosition(new T.Vector3())
      shadow(x, z, 0.105, 0.12, 12, 0.49)
      shadow(x, z, 0.061, 0.053, 4, 0.84)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const geometry = new T.PlaneGeometry(size, size).translate(0, centreY, 0.001)
  if (!['gateplate', 'junctionbox', 'speaker', 'coatrack', 'lockers', 'timeclock'].includes(name)) geometry.rotateX(-Math.PI / 2)
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const shadows = new T.InstancedMesh(geometry, mat, items.length)
  items.forEach(({ matrix }, i) => shadows.setMatrixAt(i, matrix))
  return shadows
}
