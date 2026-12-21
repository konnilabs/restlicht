import type { View } from './view'

const whole = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

// Only collect frame intervals while the panel is visible. A time window
// makes FPS independent of the monitor's refresh rate and the game's timer.
export class FrameMeter {
  private start?: number
  private count = 0

  reset() {
    this.start = undefined
    this.count = 0
  }

  sample(time: number) {
    if (this.start === undefined) {
      this.start = time
      return
    }
    const duration = time - this.start
    this.count++
    if (duration < 250) return
    const ms = duration / this.count
    this.start = time
    this.count = 0
    return { ms, fps: 1000 / ms }
  }
}

export class Monitor {
  private meter = new FrameMeter()
  private history: { fps: number; ms: number }[] = []
  private mounted: HTMLElement | null = null

  reset() {
    this.meter.reset()
    this.history.length = 0
    this.mounted = null
  }

  update(time: number, view: View) {
    const interval = this.meter.sample(time)
    if (!interval && this.mounted?.isConnected) return
    const panel = document.getElementById('dev-stats')
    if (!panel) return
    this.mounted = panel
    const stats = view.stats()
    if (interval) {
      this.history.push(interval)
      if (this.history.length > 48) this.history.shift()
    }
    const latest = this.history.at(-1)
    const mode = panel.querySelector('.metric:last-child')
    if (mode?.firstChild?.nodeType === Node.TEXT_NODE) mode.firstChild.nodeValue = stats.quality
    const fields = [
      latest ? whole.format(latest.fps) : '–',
      latest ? decimal.format(latest.ms) : '–',
      whole.format(stats.calls),
      whole.format(stats.triangles),
      whole.format(stats.geometries),
      whole.format(stats.textures),
      stats.width + ' × ' + stats.height,
    ]
    panel.querySelectorAll('b').forEach((el, i) => {
      if (el.textContent !== fields[i]) el.textContent = fields[i]
    })
    const graph = panel.querySelector('canvas')?.getContext('2d')
    if (!graph) return
    graph.clearRect(0, 0, 288, 32)
    graph.fillStyle = '#ffffff22'
    graph.fillRect(0, 19, 288, 1)
    this.history.forEach(({ ms }, i) => {
      const height = Math.min(32, Math.max(2, Math.round(ms * 0.75)))
      graph.fillStyle = ms > 25 ? '#ffbf53' : '#89e6d3'
      graph.fillRect((48 - this.history.length + i) * 6, 32 - height, 4, height)
    })
  }
}
