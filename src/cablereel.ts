import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

export function cablereelFinish(mat: MeshStandardMaterial) {
  // Both the parked lead and the steel frame carry the room's incident light.
  mat.color.multiplyScalar(mat.name === 'CableReelFrame' ? 1.65 : 1.45)
  if (mat.name === 'CableReelLead') {
    // Narrow contact shadows follow the spiral UVs. The free end and clips
    // sample the white corner, so no additional material batch is needed.
    mat.map = paint(8, 512, (g) => {
      for (let y = 0; y < 512; y += 64) {
        const groove = g.createLinearGradient(0, y, 0, y + 64)
        groove.addColorStop(0, '#fff')
        groove.addColorStop(0.26, '#f4eee8')
        groove.addColorStop(0.42, '#ad9188')
        groove.addColorStop(0.5, '#533c35')
        groove.addColorStop(0.58, '#ad9188')
        groove.addColorStop(0.74, '#f4eee8')
        groove.addColorStop(1, '#fff')
        g.fillStyle = groove
        g.fillRect(0, y, 8, 64)
      }
    })
    mat.map.flipY = false
    return
  }
  if (mat.name !== 'CableReelFace') return

  // Millimetres from the axle. The four sealing rings align with the raised
  // socket covers in cablereel.py, including the hinge and release tab.
  const map = paint(512, 512, (g) => {
    const rand = random(634)
    g.translate(256, 256)
    g.scale(512 / 332, 512 / 332)
    const dark = '#222d34'
    const orange = '#f77926'
    const cream = '#f0e5c7'
    function disc(x: number, y: number, r: number, color: string) {
      g.fillStyle = color
      g.beginPath()
      g.arc(x, y, r, 0, 2 * Math.PI)
      g.fill()
    }
    g.fillStyle = dark
    g.fillRect(-166, -166, 332, 332)
    disc(0, 0, 155, '#657177')
    disc(0, 0, 152, dark)
    disc(0, 0, 145, orange)
    disc(0, 0, 136, dark)
    disc(0, 0, 98, '#a7b0aa')
    for (const x of [-44, 44]) {
      for (const y of [-44, 44]) {
        disc(x, y, 42, '#ebe7d5')
        disc(x, y, 40, '#1a2122')
        disc(x, y, 36, '#647075')
      }
    }
    for (const x of [-82, 82]) {
      for (const y of [-82, 82]) {
        disc(x, y, 6, '#11191d')
        disc(x, y, 4, '#a5aba1')
        g.fillStyle = dark
        g.fillRect(x - 3, y - 0.9, 6, 1.8)
      }
    }
    disc(0, 0, 16, dark)
    disc(-122, 0, 23, '#14191d')
    g.textAlign = 'center'
    g.fillStyle = cream
    g.font = '800 34px "Manrope Variable", sans-serif'
    g.fillText('25 m', 0, -103)
    g.font = '800 22px "Manrope Variable", sans-serif'
    g.fillText('230 V', 0, 121)
    g.fillStyle = orange
    for (let i = -2; i <= 2; i++) g.fillRect(108, i * 7 - 1.5, 15, 3)
    for (let i = 0; i < 650; i++) {
      g.fillStyle = rand() > 0.5 ? '#ffffff29' : '#090c0c3d'
      g.fillRect(rand() * 332 - 166, rand() * 332 - 166, rand() * 3, 0.8)
    }
    // A swatch beyond the round face supplies the two plug contacts.
    g.fillStyle = '#bfbcac'
    g.fillRect(-166, 154, 12, 12)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
}
