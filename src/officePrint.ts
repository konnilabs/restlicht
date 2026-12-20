import {
  ClampToEdgeWrapping, InstancedMesh, MeshBasicMaterial, PlaneGeometry, Vector3,
  type Group, type Matrix4,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint } from './textures'

export const pocketNames = ['Vorlagen', 'Kopien']
const archiveNames = ['A – F', 'G – M', 'N – Z']
const supplyNames = ['Papier A4', 'Papier A3', 'Toner']
const tabs = ['#34586d', '#347063', '#955827']

function drawCard(g: CanvasRenderingContext2D, archive: boolean, i: number) {
  const text = archive ? archiveNames : supplyNames
  g.fillStyle = archive ? '#b5c7d4' : '#f1dfbf'
  g.fillRect(0, 0, 492, 152)
  g.fillStyle = tabs[i]
  g.fillRect(0, 0, 128, 152)
  g.textAlign = 'center'
  g.font = '800 62px "Manrope Variable", sans-serif'
  g.fillStyle = '#f2f1e9'
  g.fillText('0' + (i + 1), 64, 98)
  g.fillStyle = '#162836'
  g.font = '700 64px "Manrope Variable", sans-serif'
  g.fillText(text[i], 310, 98, 326)
  const lip = g.createLinearGradient(0, 0, 0, 152)
  lip.addColorStop(0, '#14233366')
  lip.addColorStop(0.13, '#14233300')
  lip.addColorStop(0.94, '#14233300')
  lip.addColorStop(1, '#14233333')
  g.fillStyle = lip
  g.fillRect(0, 0, 492, 152)
}

export function filingCard(archive: boolean, i: number) {
  return paint(492, 152, (g) => drawCard(g, archive, i))
}

// Two columns of three filing cards, with the two tray labels in the last
// row. Extend the paper beyond each UV rectangle to keep mipmaps clean.
const width = 512, height = 192
export function printMaterial() {
  const map = paint(2 * width, 4 * height, (g) => {
    for (let col = 0; col < 2; col++) {
      for (let row = 0; row < 4; row++) {
        g.save()
        g.translate(col * width, row * height)
        if (row === 3) {
          g.fillStyle = '#f0e7d0'
          g.fillRect(0, 0, width, height)
          g.fillStyle = '#263540'
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.font = '600 72px "Manrope Variable", sans-serif'
          g.fillText(pocketNames[col], width / 2, height / 2, 440)
        } else {
          g.fillStyle = col === 0 ? '#b5c7d4' : '#f1dfbf'
          g.fillRect(0, 0, width, height)
          g.fillStyle = tabs[row]
          g.fillRect(0, 0, 138, height)
          g.translate(10, 20)
          drawCard(g, col === 0, row)
        }
        g.restore()
      }
    }
  })
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  const material = new MeshBasicMaterial({ map })
  material.color.setScalar(0.54)
  return material
}

type Contents = 'archive' | 'supplies' | 'tray'

// Same offsets as the classic inserts. Stay in front of the paper but
// behind the metal rails. The parent matrix includes yaw and scale.
export function officeInserts(
  source: Group, material: MeshBasicMaterial, contents: Contents,
  items: { matrix: Matrix4 }[]
) {
  const tray = contents === 'tray'
  const anchors = tray ? ['left', 'right'] : ['card1', 'card2', 'card3']
  const panels = anchors.map((id, i) => {
    const p = source.getObjectByName('anchor_' + id)!.getWorldPosition(new Vector3())
    const plane = tray ? new PlaneGeometry(0.163, 0.042) : new PlaneGeometry(0.248, 0.078)
    plane.translate(p.x, p.y, p.z + (tray ? 0.001 : 0.002))
    const col = tray ? i : contents === 'archive' ? 0 : 1
    const row = tray ? 3 : i
    const uv = plane.getAttribute('uv')
    const h = tray ? 126 : 152
    for (let j = 0; j < uv.count; j++) {
      const u = col * width + 10 + uv.getX(j) * 492
      const v = (row + 0.5) * height + (0.5 - uv.getY(j)) * h
      uv.setXY(j, u / (2 * width), 1 - v / (4 * height))
    }
    return plane
  })
  const mesh = new InstancedMesh(mergeGeometries(panels), material, items.length)
  mesh.name = 'office/inserts/' + contents
  for (const plane of panels) plane.dispose()
  items.forEach(({ matrix }, i) => mesh.setMatrixAt(i, matrix))
  return mesh
}
