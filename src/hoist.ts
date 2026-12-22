import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

export function hoistFinish(mat: MeshStandardMaterial) {
  // Keep the enamel and the stamped steel legible in the unlit pump bays.
  // Both still follow the room's probes and inspection light.
  mat.color.multiplyScalar(mat.name === 'HoistCoat' ? 1.65 : 1.4)
  if (mat.name !== 'HoistSteel') return
  // Only the circular end cap has a UV island. The rest of the steel shares
  // the white corner texel, so the load plate needs no extra draw call.
  const map = paint(256, 256, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#1b2022'
    g.beginPath()
    g.arc(128, 128, 122, 0, 2 * Math.PI)
    g.fill()
    g.strokeStyle = '#dfaa42'
    g.lineWidth = 3
    g.beginPath()
    g.arc(128, 128, 110, 0, 2 * Math.PI)
    g.stroke()
    g.fillStyle = '#dfaa42'
    g.fillRect(70, 67, 116, 5)
    g.fillStyle = '#fffae8'
    g.textAlign = 'center'
    g.font = 'bold 98px Arial, sans-serif'
    g.fillText('500', 128, 157)
    g.font = 'bold 42px Arial, sans-serif'
    g.fillText('kg', 128, 200)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
}
