import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { random } from './levels'
import { paint } from './textures'

// The canvas uses millimetres on the flat part of the rolled steel sheet.
// Each distinct room number gets one map shared by all its entrances.
export function pumpsignFinish(mat: MeshStandardMaterial, variant: string) {
  if (mat.name !== 'PumpSignEnamel') return
  const map = paint(1024, 136, (g) => {
    g.scale(1024 / 1636, 136 / 216)
    const red = '#873722'
    const ivory = '#fff2d6'
    g.fillStyle = red
    g.fillRect(0, 0, 1636, 216)
    g.lineWidth = 6
    g.strokeStyle = ivory
    g.beginPath()
    g.roundRect(11, 11, 1614, 194, 11)
    g.stroke()

    // Preserve the two original wall markings in the classic tunnels.
    g.textAlign = 'center'
    g.fillStyle = ivory
    g.font = '800 155px "Manrope Variable", sans-serif'
    if (variant === 'classic/03') {
      g.fillText('P – 03', 818, 164)
      for (const x of [126, 1128]) g.fillRect(x, 103, 382, 10)
    } else {
      const classic = variant === 'classic/02'
      const number = classic ? '02' : variant.padStart(2, '0')
      const badge = classic ? 66 : 1250
      if (classic) {
        g.font = '800 170px "Manrope Variable", sans-serif'
        g.fillText('PUMPEN', 1085, 170, 858)
      } else {
        g.fillText('PUMPENRAUM', 724, 164, 982)
      }
      g.beginPath()
      g.roundRect(badge, 27, 320, 162, 8)
      g.fill()
      g.fillStyle = red
      g.font = '800 171px "Manrope Variable", sans-serif'
      g.fillText(number, badge + 160, 170, 284)

      // Line symbol for a hydraulic pump, with inlet and discharge pipes.
      g.save()
      g.translate(classic ? 525 : 123, 108)
      g.strokeStyle = g.fillStyle = ivory
      g.lineWidth = 10
      g.beginPath()
      g.arc(0, 0, 52, 0, Math.PI * 2)
      g.stroke()
      g.fillRect(-75, -5, 23, 10)
      g.fillRect(52, -5, 23, 10)
      g.beginPath()
      g.moveTo(-4, -30)
      g.lineTo(48, 0)
      g.lineTo(-4, 30)
      g.fill()
      g.restore()
    }

    // Small chips stay along the rolled edge and around the four screws.
    const rand = random(810 + Number(variant.split('/').pop()))
    for (let i = 0; i < 85; i++) {
      const x = rand() * 1636
      const y = rand() < 0.5 ? 0 : 216
      g.fillStyle = rand() > 0.5 ? '#271b17aa' : '#cdb693a8'
      g.beginPath()
      g.ellipse(x, y, 2 + rand() * 12, 1 + rand() ** 3 * 13, rand() - 0.5, 0, 2 * Math.PI)
      g.fill()
    }
    for (const x of [26, 1610]) {
      for (const y of [30, 186]) {
        const stain = g.createRadialGradient(x, y, 11, x, y, 28)
        stain.addColorStop(0, '#321b12c8')
        stain.addColorStop(1, '#321b1200')
        g.fillStyle = stain
        g.fillRect(x - 28, y - 28, 56, 56)
      }
    }
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
  // Keep the pale lettering readable under shaded lintels without emission.
  mat.color.setScalar(2.35)
}
