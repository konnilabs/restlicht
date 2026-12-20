import * as T from 'three'
import { random } from './levels'

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
export type Finish = 'carpet' | 'terrazzo' | 'concrete' | 'plaster' | 'ceiling' | 'fabric' | 'wet' | 'metal'
export function texture(kind: Finish) {
  const rand = random(1761)
  return paint(512, 512, (g) => {
    const textile = kind === 'carpet' || kind === 'fabric',
      stone = kind === 'wet' || kind === 'concrete'
    const image = g.createImageData(512, 512)
    for (let i = 0; i < 512 * 512; i++) {
      const x = i % 512,
        y = i >> 9
      let v = 229 + (rand() - 0.5) * (textile ? 78 : stone ? 54 : 23)
      if (textile) v -= x % 3 === 0 ? 28 : y % 3 === 0 ? 13 : 0
      if (stone) v -= 10 * Math.sin(x * 0.04 + y * 0.05) + 10 * Math.sin(y * 0.15 + Math.sin(x * 0.025))
      if (kind === 'ceiling' && rand() < 0.075) v -= 75
      image.data.set([v, v, v, 255], i * 4)
    }
    g.putImageData(image, 0, 0)
    if (stone) {
      for (let i = 0; i < 1200; i++) {
        const w = rand() ** 3 * 80 + 1,
          h = rand() * w + 1
        g.fillStyle = 'rgba(25,23,20,' + rand() * 0.06 + ')'
        g.fillRect(rand() * 512, rand() * 512, w, h)
      }
      for (let i = 0; i < 48; i++) {
        g.fillStyle = 'rgba(9,11,12,' + rand() * 0.17 + ')'
        g.fillRect(rand() * 512, 0, rand() * 6, rand() * 390)
      }
      if (kind === 'concrete')
        for (const x of [38, 474])
          for (const y of [38, 474]) {
            g.beginPath()
            g.arc(x, y, 4, 0, Math.PI * 2)
            g.fillStyle = '#777'
            g.fill()
          }
    }
    if (kind === 'terrazzo')
      for (let i = 0; i < 22000; i++) {
        const n = rand() * 2.2
        g.fillStyle = rand() < 0.5 ? '#4a434044' : '#fff9'
        g.fillRect(rand() * 512, rand() * 512, n, n * 1.6)
      }
    if (kind !== 'plaster' && kind !== 'fabric') {
      g.strokeStyle = kind === 'ceiling' ? '#56585d' : kind === 'carpet' ? '#6666' : '#393c3f88'
      g.lineWidth = kind === 'ceiling' ? 6 : 2
      g.strokeRect(0, 0, 512, 512)
      if (kind === 'ceiling') {
        g.lineWidth = 3
        g.strokeRect(0, 0, 256, 256)
        g.strokeRect(256, 256, 256, 256)
        g.strokeStyle = '#fff9'
        g.strokeRect(4, 4, 248, 248)
        g.strokeRect(260, 260, 248, 248)
      }
    }
  })
}
