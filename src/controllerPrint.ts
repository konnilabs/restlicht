import { paint } from './textures'

// Coordinates match the dial discs and three enamel plates in controller.py.
export function controllerPrint() {
  return paint(1024, 768, (g) => {
    const ink = '#172328'
    const ivory = '#fff9df'
    g.fillStyle = ink
    g.fillRect(0, 0, 1024, 768)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [i, label] of ['VORLAUF', 'RÜCKLAUF'].entries()) {
      const x = 256 + i * 512
      g.fillStyle = ivory
      g.font = 'bold 62px Arial, sans-serif'
      g.fillText(label, x, 712)
      g.save()
      g.translate(x, 256)
      const rim = g.createRadialGradient(0, 0, 180, 0, 0, 245)
      rim.addColorStop(0, ivory)
      rim.addColorStop(1, '#c2bda6')
      g.fillStyle = rim
      g.beginPath()
      g.arc(0, 0, 248, 0, 2 * Math.PI)
      g.fill()

      // 270 degree scale, 0.2 bar subdivisions and a marked operating range.
      const angle = (bar: number) => (bar - 5) * 0.15 * Math.PI
      const band = (lo: number, hi: number, color: string) => {
        g.strokeStyle = color
        g.lineWidth = 12
        g.beginPath()
        g.arc(0, 0, 221, angle(lo) - Math.PI / 2, angle(hi) - Math.PI / 2)
        g.stroke()
      }
      band(i ? 2 : 5, i ? 4 : 7, '#218177')
      band(8, 10, '#c23824')
      g.fillStyle = ink
      g.font = 'bold 39px Arial, sans-serif'
      for (let tick = 0; tick <= 50; tick++) {
        const a = angle(tick / 5)
        const major = tick % 5 === 0
        g.save()
        g.rotate(a)
        if (major) g.fillRect(-4, -215, 8, 32)
        else g.fillRect(-2, -215, 4, 16)
        g.restore()
        if (major) g.fillText(String(tick / 5), Math.sin(a) * 154, -Math.cos(a) * 154)
      }
      g.font = 'bold 42px Arial, sans-serif'
      g.fillText('bar', 0, 101)
      g.font = '24px Arial, sans-serif'
      g.fillText('Kl. 1,6', 0, 160)
      g.restore()
    }

    g.fillStyle = '#ffbf63'
    g.fillRect(87, 546, 150, 88)
    g.fillStyle = ink
    g.font = 'bold 80px Arial, sans-serif'
    g.fillText('02', 162, 595)
    g.fillStyle = ivory
    g.fillText('PUMPGRUPPE', 594, 595)
  })
}
