import { ClampToEdgeWrapping, type MeshStandardMaterial } from 'three'
import { paint } from './textures'

export function suitcaseFinish(mat: MeshStandardMaterial) {
  if (mat.name !== 'SuitcaseTrim') return

  // The ticket spans the folded strip in tools/blender/suitcase.py.
  // Unprinted parts of the metalwork sample the cool grey edge at UV (0, 1).
  const map = paint(256, 768, (g) => {
    g.fillStyle = '#bbc2c8'
    g.fillRect(0, 0, 256, 768)
    g.fillStyle = '#fff6db'
    g.fillRect(16, 0, 224, 722)
    g.fillStyle = '#e9a549'
    g.fillRect(16, 46, 224, 48)
    g.fillRect(16, 624, 224, 14)
    g.fillStyle = '#182333'
    g.textAlign = 'center'
    // Same Oslo service as the terminal B departure board.
    g.font = '800 34px "Manrope Variable"'
    g.fillText('RL 331', 128, 82)
    g.font = '800 86px "Manrope Variable"'
    g.fillText('OSL', 128, 184, 190)
    g.font = '500 29px "IBM Plex Mono"'
    g.fillText('OSLO  06:13', 128, 231, 184)
    g.fillRect(36, 256, 184, 4)
    for (let i = 0; i < 32; i++) {
      const thickness = [3, 5, 2, 4, 6, 2, 3][i % 7]
      g.fillRect(46, 284 + i * 8, 164, thickness)
    }
    g.fillText('00 0542 17', 128, 588, 182)
    g.font = '500 24px "IBM Plex Mono"'
    g.fillText('RL 331', 128, 688)
  })
  map.flipY = false
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  mat.map = map
}
