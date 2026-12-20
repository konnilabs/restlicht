import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

// Printed aluminium, socket inserts and the inductive charging mark share the
// existing rail material. Unprinted frame parts sample the plain corner.
export function chargebenchFinish(mat: MeshStandardMaterial) {
  if (mat.name !== 'BenchRail') return
  mat.map = paint(1024, 512, (g) => {
    const white = '#e3ecf2', amber = '#ffbd4b'
    function disc(x: number, y: number, radius: number, color: string) {
      g.fillStyle = color
      g.beginPath()
      g.arc(x, y, radius, 0, 2 * Math.PI)
      g.fill()
    }
    function bolt(x: number, y: number, scale: number) {
      g.save()
      g.translate(x, y)
      g.scale(scale, scale)
      g.beginPath()
      g.moveTo(6, -29)
      for (const [a, b] of [[-17, 3], [-3, 3], [-7, 29], [17, -4], [3, -4]]) g.lineTo(a, b)
      g.closePath()
      g.fillStyle = amber
      g.fill()
      g.restore()
    }
    g.fillStyle = '#495464'
    g.fillRect(0, 0, 1024, 512)
    g.fillStyle = '#1c2c3b'
    g.fillRect(50, 20, 924, 320)
    g.fillStyle = amber
    g.fillRect(70, 31, 884, 13)
    g.textAlign = 'center'
    g.font = 'bold 43px sans-serif'
    g.fillStyle = white
    g.fillText('LADEN', 407, 123)
    g.fillStyle = amber
    g.fillText('/', 503, 123)
    g.fillStyle = '#aec9dd'
    g.fillText('CHARGE', 621, 123)
    bolt(512, 200, 1)
    for (const side of [-1, 1]) {
      const x = 512 + side * 306
      g.font = 'bold 25px sans-serif'
      g.fillStyle = white
      g.fillText('230 V~', x, 125)
      g.font = 'bold 21px sans-serif'
      g.fillStyle = '#afc5d6'
      g.fillText('MAX. 100 W', x, 290)
      g.fillText('USB', 512 + side * 119, 252)
      g.fillStyle = '#657580'
      g.fillRect(512 + side * 210 - 1, 85, 2, 200)
      g.fillStyle = '#273a4c'
      g.fillRect(512 + side * 411 - 5, 179, 10, 2)
    }
    // Both recessed socket floors have a 42 mm diameter and 19 mm pin pitch.
    disc(240, 430, 67, '#405360')
    disc(240, 430, 56, '#647482')
    for (const x of [213, 267]) {
      disc(x, 430, 10, '#29384a')
      disc(x, 429, 7.5, '#070f19')
    }
    disc(600, 430, 76, '#17263c')
    disc(600, 430, 54, '#86a4b7')
    disc(600, 430, 50, '#17263c')
    bolt(600, 430, 1.15)
  })
  mat.map.flipY = false
  mat.map.wrapS = mat.map.wrapT = ClampToEdgeWrapping
  mat.color.setScalar(1)
  // Diffuse anti-glare coating keeps the lettering legible in the low sun.
  mat.metalness = 0.1
  mat.roughness = 0.77
}
