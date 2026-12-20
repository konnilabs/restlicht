import type { Level, Pose, Rect } from './types'

export function floorPlan(level: Level, p: Pose, canvas: HTMLCanvasElement, detail: boolean) {
  // Keep the raster under mobile canvas limits. Symbols stay visible even when
  // the largest building has to fit on a phone in portrait orientation.
  const wide = Math.max(level.width, level.depth)
  const symbol = level.campaign && !detail ? Math.max(1, wide / 34) : 1
  const edge = 1.6 * symbol
  const scale = Math.min(32, 2560 / (wide + 2 * edge))
  canvas.width = scale * (level.width + 2 * edge)
  canvas.height = scale * (level.depth + 2 * edge)
  const g = canvas.getContext('2d')!
  g.scale(scale, scale)
  g.translate(edge, edge)
  g.fillStyle = '#18252b'
  g.fillRect(0, 0, level.width, level.depth)
  g.fillStyle = '#213037'
  for (let x = 1; x < level.width; x++) g.fillRect(x, 0, 0.023, level.depth)
  for (let z = 1; z < level.depth; z++) g.fillRect(0, z, level.width, 0.023)
  const draw = ({ x, z, w, d }: Rect) => g.fillRect(x - w / 2, z - d / 2, w, d)
  if (level.lowCeilings?.length) {
    g.save()
    g.strokeStyle = '#91b5bd'
    g.lineWidth = 0.08
    g.setLineDash([0.24, 0.16])
    for (const { x, z, w, d } of level.lowCeilings) g.strokeRect(x - w / 2, z - d / 2, w, d)
    g.restore()
  }
  g.fillStyle = '#536169'
  level.obstacles.forEach(draw)
  const minWall = level.campaign && !detail ? wide / 292 : 0
  for (const w of level.walls) {
    g.fillStyle = 'surface' in w && w.surface === 'glass' ? '#85aabe' : '#c2cece'
    draw({ ...w, w: Math.max(minWall, w.w), d: Math.max(minWall, w.d) })
  }
  g.save()
  g.translate(level.exit.x, level.exit.z)
  g.scale(symbol, symbol)
  g.shadowColor = '#69ffe4'
  g.shadowBlur = 22
  g.fillStyle = '#7affe4'
  for (let i = 0; i < 7; i++) g.fillRect(-1.11 + 0.347 * i, -0.44, 0.154, 0.88)
  g.restore()
  g.translate(p.x, p.z)
  g.scale(symbol, symbol)
  g.rotate(-p.yaw)
  g.shadowColor = '#ffbf53'
  g.shadowBlur = 16
  g.fillStyle = '#ffbf53'
  g.beginPath()
  g.moveTo(0, -0.87)
  g.lineTo(0.61, 0.61)
  g.lineTo(0, 0.34)
  g.lineTo(-0.61, 0.61)
  g.closePath()
  g.strokeStyle = '#15191e'
  g.lineWidth = 0.15
  g.stroke()
  g.fill()
  if (detail) {
    const pane = canvas.parentElement!
    pane.scrollLeft = (p.x + edge) * scale - pane.clientWidth / 2
    pane.scrollTop = (p.z + edge) * scale - pane.clientHeight / 2
  }
}
