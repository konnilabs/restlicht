import { ClampToEdgeWrapping } from 'three'
import { paint } from './textures'

// The backlit LCD uses the office's fixed time, including on an offline start.
export function copierDisplay(time: string) {
  const map = paint(512, 288, (g) => {
    const ink = '#0a2537'
    const lcd = '#aaebf5'
    g.fillStyle = lcd
    g.fillRect(0, 0, 512, 288)
    g.fillStyle = ink
    g.fillRect(0, 0, 512, 68)
    g.fillStyle = '#64f9af'
    g.beginPath()
    g.arc(32, 34, 11, 0, 2 * Math.PI)
    g.fill()
    g.fillStyle = '#e2fbff'
    g.font = 'bold 36px Arial, sans-serif'
    g.fillText('Kopierbereit', 60, 46)
    g.textAlign = 'right'
    g.fillText(time, 490, 46)

    // Two offset sheets with a folded corner, legible from the doorway.
    g.strokeStyle = ink
    g.lineWidth = 7
    g.stroke(new Path2D('M85 210H32V126 M53 184V101H101L125 125V184Z M100 102V127H124'))
    g.fillStyle = ink
    g.fillRect(290, 92, 3, 172)
    g.font = 'bold 74px Arial, sans-serif'
    g.fillText('A4', 247, 177)
    g.font = 'bold 37px Arial, sans-serif'
    g.fillText('100 %', 140, 254)
    g.fillText('S/W', 246, 254)
    g.font = 'bold 147px Arial, sans-serif'
    g.fillText('01', 480, 209)
    g.font = 'bold 33px Arial, sans-serif'
    g.fillText('Kopien', 451, 254)
  })
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  map.flipY = false
  return map
}
