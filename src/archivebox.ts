import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

// tools/blender/archivebox.py maps the lid skirt to the upper strip,
// the side panels to the rest. The stock colour comes from the GLB.
function cardboard(blue: boolean) {
  return paint(512, 512, (g) => {
    const rand = random(blue ? 1203 : 1204)
    const sheet = g.createImageData(512, 512)
    for (let i = 0; i < sheet.data.length; i += 4) {
      const grain = 226 + (rand() - 0.5) * 34 + Math.sin(i / 4 % 512 * 1.05) * 3
      sheet.data[i] = sheet.data[i + 1] = sheet.data[i + 2] = grain
      sheet.data[i + 3] = 255
    }
    g.putImageData(sheet, 0, 0)
    for (let i = 0; i < 1450; i++) {
      g.fillStyle = rand() > 0.5 ? '#493e3124' : '#ffffff8a'
      g.fillRect(rand() * 512, rand() * 512, rand() * 4, 0.8)
    }
    g.fillStyle = '#ffffff6b'
    g.fillRect(0, 0, 512, 80)
    // A swatch reserved for the underside of the lid and the interior.
    g.fillStyle = '#434343'
    g.fillRect(0, 0, 8, 512)
    for (const x of [44, 467]) {
      g.fillStyle = '#3a302f80'
      g.fillRect(x, 90, 1.7, 422)
      g.fillStyle = '#ffffff96'
      g.fillRect(x + 1.7, 90, 2, 422)
    }
    const edge = g.createLinearGradient(0, 92, 0, 118)
    edge.addColorStop(0, '#241b16cd')
    edge.addColorStop(0.25, '#241b1648')
    edge.addColorStop(1, '#241b1600')
    g.fillStyle = edge
    g.fillRect(0, 84, 512, 34)
  })
}

// Two 704 × 210 paper labels in one atlas. The bottom margin supplies
// the plain paper reverse and the dark folder inside each box.
function labels() {
  return paint(768, 512, (g) => {
    g.fillStyle = '#ede7d7'
    g.fillRect(0, 0, 768, 512)
    g.fillStyle = '#221d19'
    g.fillRect(0, 464, 768, 48)
    for (const [i, title] of ['PROJEKTE', 'RECHNUNGEN'].entries()) {
      g.save()
      g.translate(32, 10 + i * 228)
      g.fillStyle = i ? '#355d71' : '#963e29'
      g.fillRect(-28, -6, 166, 222)
      g.textAlign = 'center'
      g.font = '800 90px "Manrope Variable", sans-serif'
      g.fillStyle = '#faf4e9'
      g.fillText('0' + (i + 1), 69, 136, 112)
      g.textAlign = 'left'
      g.fillStyle = '#1f3038'
      g.font = '800 69px "Manrope Variable", sans-serif'
      g.fillText(title, 166, 93, 508)
      g.fillRect(168, 116, 508, 4)
      g.font = 'bold 35px monospace'
      g.fillText('A L T A B L A G E', 168, 172)
      for (let x = 570; x < 673; x += 7) g.fillRect(x, 142, x % 4 + 2, 34)
      g.restore()
    }
  })
}

export function archiveboxFinish(mat: MeshStandardMaterial) {
  const print = mat.name === 'ArchivePrint'
  mat.map = print ? labels() : cardboard(mat.name === 'ArchiveBlue')
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  mat.color.multiplyScalar(print ? 1.7 : 2.15)
}
