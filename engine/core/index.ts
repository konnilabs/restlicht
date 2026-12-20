export type Axes<K extends string> = Readonly<Partial<Record<K, number>>>
export interface Inputs<A, H extends string, D extends string> {
  readonly actions: readonly A[]
  readonly held: Axes<H>
  readonly deltas: Axes<D>
}
export interface Tick<A, H extends string, D extends string> extends Inputs<A, H, D> {
  readonly tick: number
  /** Fixed interval in seconds. */
  readonly dt: number
}
export interface Frame {
  /** Monotonic host timestamp in milliseconds. */
  readonly now: number
  readonly alpha: number
  readonly steps: number
  readonly droppedMs: number
}
/** Registration order is execution order. Dependencies must precede their consumers. */
export interface System<A = never, H extends string = never, D extends string = never, C = never> {
  readonly id: string
  readonly dependsOn?: readonly string[]
  start?(): void
  control?(control: C): void
  sample?(now: number): void
  beforeTick?(tick: number): void
  tick?(step: Tick<A, H, D>): void
  render?(frame: Frame): void
  dispose?(): void
}

export class Runtime<A = never, H extends string = never, D extends string = never, C = never> {
  private readonly systems: System<A, H, D, C>[] = []
  private owned: System<A, H, D, C>[] = []
  private state: 'new' | 'starting' | 'running' | 'disposed' = 'new'
  private stopped = false

  private readonly hz: number
  private readonly maxSteps: number
  private previous?: number
  private fraction = 0
  private count = 0

  constructor({ hz = 60, maxSteps = 5 }: { hz?: number; maxSteps?: number } = {}) {
    if (!Number.isFinite(hz) || hz <= 0 || !Number.isSafeInteger(maxSteps) || maxSteps < 1)
      throw new RangeError('Invalid simulation rate or catch-up limit')
    this.hz = hz
    this.maxSteps = maxSteps
  }

  /** The only time driver. Render also runs when paused and on frames without a tick. */
  frame(time: number): Frame {
    if (!this.running || !Number.isFinite(time)) throw new Error('Invalid frame')
    const now = Math.max(this.previous ?? time, time)
    const elapsed = now - (this.previous ?? now)
    this.previous = now
    for (const system of this.systems) system.sample?.(now)
    if (!this.stopped && this.previous !== undefined) this.fraction += (elapsed * this.hz) / 1000
    const whole = Math.floor(this.fraction + 1e-9)
    this.fraction = Math.max(0, this.fraction - whole)
    const budget = Math.min(whole, this.maxSteps)
    let steps = 0
    while (steps < budget && this.previous !== undefined && !this.stopped) {
      for (const system of this.systems) system.beforeTick?.(this.count)
      if (this.previous === undefined || this.stopped) break
      const step = { ...this.consume(), tick: this.count++, dt: 1 / this.hz }
      steps++
      for (const system of this.systems) system.tick?.(step)
    }
    const result = { now, steps, alpha: this.fraction, droppedMs: ((whole - budget) * 1000) / this.hz }
    for (const system of this.systems) system.render?.(result)
    return result
  }

  get running() {
    return this.state === 'running'
  }
  get paused() {
    return this.stopped
  }

  add(system: System<A, H, D, C>) {
    if (this.state !== 'new') throw new Error('Registration closed')
    this.systems.push(system)
    return this
  }

  start() {
    if (this.state !== 'new') throw new Error('Cannot start twice')
    const seen = new Set<string>()
    for (const { id, dependsOn } of this.systems) {
      if (!id || seen.has(id)) throw new Error('Invalid system ID: ' + id)
      for (const dependency of dependsOn ?? [])
        if (!seen.has(dependency)) throw new Error(id + ' requires earlier system ' + dependency)
      seen.add(id)
    }
    this.state = 'starting'
    try {
      for (const system of this.systems) {
        this.owned.push(system) // also release partially acquired resources on failure
        system.start?.()
        if (this.state !== 'starting') return
      }
      this.state = 'running'
    } catch (error) {
      try {
        this.dispose()
      } catch (cleanup) {
        throw new AggregateError([error, cleanup], 'Startup failed')
      }
      throw error
    }
  }

  private actions: A[] = []
  private held: Partial<Record<H, number>> = {}
  private deltas: Partial<Record<D, number>> = {}
  private controls: C[] = []
  private draining = false

  // Control commands run synchronously, including resume and menu navigation.
  // Nested dispatch waits for all systems to observe the current command.
  control(command: C) {
    if (!this.running) return
    this.controls.push(command)
    if (this.draining) return
    this.draining = true
    try {
      while (this.controls.length) {
        const next = this.controls.shift()!
        for (const system of this.systems) system.control?.(next)
      }
    } finally {
      this.controls.length = 0
      this.draining = false
    }
  }

  action(command: A) {
    if (this.running && !this.paused) this.actions.push(command)
  }
  hold(key: H, value: number) {
    if (this.running && !this.paused) this.held[key] = value
  }
  delta(key: D, amount: number) {
    if (this.running && !this.paused) this.deltas[key] = (this.deltas[key] ?? 0) + amount
  }
  consume(): Inputs<A, H, D> {
    const input = { actions: this.actions, held: { ...this.held }, deltas: this.deltas }
    this.actions = []
    this.deltas = {}
    return input
  }
  reset() {
    this.previous = undefined
    this.fraction = 0
    this.actions = []
    this.held = {}
    this.deltas = {}
  }
  pause() {
    this.stopped = true
    this.reset()
  }
  resume() {
    if (this.stopped) this.reset()
    this.stopped = false
  }

  dispose() {
    if (this.state === 'disposed') return
    this.state = 'disposed'
    this.controls.length = 0
    this.reset()
    const errors = []
    for (const system of this.owned.reverse()) {
      try {
        system.dispose?.()
      } catch (error) {
        errors.push(error)
      }
    }
    this.owned = []
    this.systems.length = 0
    if (errors.length) throw new AggregateError(errors, 'System cleanup failed')
  }
}
